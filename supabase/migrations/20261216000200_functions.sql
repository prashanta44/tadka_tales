-- Tadka Tales: business functions (orders, payments, content, analytics, rate limiting, audit)

-- ---------------------------------------------------------------------------
-- Audit trigger: records actor, action, entity and a compact diff.
-- ---------------------------------------------------------------------------
create or replace function public.audit_row_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_row jsonb := coalesce(v_new, v_old);
  v_changes jsonb;
begin
  -- Seed data is not administrative activity.
  if coalesce(current_setting('tadka.seeding', true), '') = 'on' then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(n.key, jsonb_build_object('from', v_old -> n.key, 'to', n.value))
      into v_changes
    from jsonb_each(v_new) n
    where n.key not in ('updated_at') and (v_old -> n.key) is distinct from n.value;
    if v_changes is null then
      return new;
    end if;
  else
    v_changes := v_row;
  end if;

  insert into public.audit_logs (actor_id, action, entity, entity_id, changes)
  values (
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'key', v_row ->> 'user_id', v_row ->> 'product_id'),
    v_changes
  );
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['products','categories','modifier_groups','modifier_options','product_modifier_groups',
    'meal_combos','meal_combo_items','coupons','delivery_zones','site_settings','content_blocks','user_roles','media_assets'] loop
    execute format('create trigger audit_changes after insert or update or delete on public.%I for each row execute function public.audit_row_change()', t);
  end loop;
end $$;

-- Customer account status changes are audited too (not every profile edit).
create or replace function public.audit_profile_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    insert into public.audit_logs (actor_id, action, entity, entity_id, changes)
    values (auth.uid(), 'update', 'profiles', new.id::text,
      jsonb_build_object('status', jsonb_build_object('from', old.status, 'to', new.status)));
  end if;
  return new;
end $$;
create trigger audit_profile_status after update on public.profiles
  for each row execute function public.audit_profile_status();

-- ---------------------------------------------------------------------------
-- Rate limiting (fixed window). Returns true when the call is allowed.
-- ---------------------------------------------------------------------------
create or replace function public.rate_limit_hit(p_key text, p_max int, p_window_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_count int;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update set
    count = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.count + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning count into v_count;
  return v_count <= p_max;
end $$;

-- ---------------------------------------------------------------------------
-- Order lifecycle
-- ---------------------------------------------------------------------------
create or replace function public.order_transition_allowed(
  p_from public.order_status, p_to public.order_status, p_fulfilment public.fulfilment_type
) returns boolean
language sql immutable set search_path = '' as $$
  select case p_from
    when 'placed' then p_to in ('confirmed', 'cancelled')
    when 'confirmed' then p_to in ('preparing', 'cancelled')
    when 'preparing' then p_to in ('ready', 'cancelled') or (p_to = 'out_for_delivery' and p_fulfilment = 'delivery')
    when 'ready' then (p_to = 'collected' and p_fulfilment = 'pickup') or (p_to = 'out_for_delivery' and p_fulfilment = 'delivery')
    when 'out_for_delivery' then p_to = 'delivered'
    else false
  end;
$$;

-- Creates an order atomically from a payload priced on the server. Callable by the service role only.
create or replace function public.create_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_existing public.orders%rowtype;
  v_order_id uuid;
  v_number text;
  v_coupon public.coupons%rowtype;
  v_used int;
  v_item jsonb;
begin
  select * into v_existing from public.orders where idempotency_key = p ->> 'idempotency_key';
  if found then
    return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number, 'created', false);
  end if;

  begin
    if nullif(p ->> 'coupon_id', '') is not null then
      select * into v_coupon from public.coupons where id = (p ->> 'coupon_id')::uuid for update;
      if not found or not v_coupon.is_active then
        raise exception 'COUPON_INVALID';
      end if;
      if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
        raise exception 'COUPON_EXHAUSTED';
      end if;
      if v_coupon.per_customer_limit is not null then
        select count(*) into v_used from public.coupon_redemptions
        where coupon_id = v_coupon.id
          and (customer_phone = p ->> 'customer_phone'
               or (nullif(p ->> 'user_id', '') is not null and user_id = (p ->> 'user_id')::uuid));
        if v_used >= v_coupon.per_customer_limit then
          raise exception 'COUPON_CUSTOMER_LIMIT';
        end if;
      end if;
      update public.coupons set used_count = used_count + 1 where id = v_coupon.id;
    end if;

    v_number := 'TT' || nextval('public.order_number_seq')::text;

    insert into public.orders (
      order_number, user_id, access_token_hash, idempotency_key, payment_method, payment_status, fulfilment,
      customer_name, customer_phone, customer_email, address, delivery_instructions,
      subtotal_paise, discount_paise, delivery_fee_paise, tax_paise, total_paise,
      coupon_id, coupon_code, prep_minutes, eta_minutes
    ) values (
      v_number,
      nullif(p ->> 'user_id', '')::uuid,
      p ->> 'access_token_hash',
      p ->> 'idempotency_key',
      (p ->> 'payment_method')::public.payment_method,
      'pending',
      (p ->> 'fulfilment')::public.fulfilment_type,
      p ->> 'customer_name',
      p ->> 'customer_phone',
      nullif(p ->> 'customer_email', ''),
      case when jsonb_typeof(p -> 'address') = 'object' then p -> 'address' end,
      nullif(p ->> 'delivery_instructions', ''),
      (p ->> 'subtotal_paise')::int,
      (p ->> 'discount_paise')::int,
      (p ->> 'delivery_fee_paise')::int,
      (p ->> 'tax_paise')::int,
      (p ->> 'total_paise')::int,
      nullif(p ->> 'coupon_id', '')::uuid,
      nullif(p ->> 'coupon_code', ''),
      (p ->> 'prep_minutes')::int,
      (p ->> 'eta_minutes')::int
    ) returning id into v_order_id;

    for v_item in select * from jsonb_array_elements(p -> 'items') loop
      insert into public.order_items (
        order_id, product_id, combo_id, name, is_veg, unit_price_paise, quantity, modifiers, notes, line_total_paise, category_name
      ) values (
        v_order_id,
        nullif(v_item ->> 'product_id', '')::uuid,
        nullif(v_item ->> 'combo_id', '')::uuid,
        v_item ->> 'name',
        coalesce((v_item ->> 'is_veg')::boolean, true),
        (v_item ->> 'unit_price_paise')::int,
        (v_item ->> 'quantity')::int,
        coalesce(v_item -> 'modifiers', '[]'::jsonb),
        nullif(v_item ->> 'notes', ''),
        (v_item ->> 'line_total_paise')::int,
        v_item ->> 'category_name'
      );
    end loop;

    if v_coupon.id is not null then
      insert into public.coupon_redemptions (coupon_id, order_id, user_id, customer_phone, discount_paise)
      values (v_coupon.id, v_order_id, nullif(p ->> 'user_id', '')::uuid, p ->> 'customer_phone', (p ->> 'discount_paise')::int);
    end if;

    insert into public.payments (order_id, provider, amount_paise, status)
    values (v_order_id, case when p ->> 'payment_method' = 'cod' then 'cod' else 'razorpay' end, (p ->> 'total_paise')::int, 'pending');

    insert into public.order_status_history (order_id, from_status, to_status, note)
    values (v_order_id, null, 'placed', 'Order placed');
  exception when unique_violation then
    -- A concurrent request with the same idempotency key won the race.
    select * into v_existing from public.orders where idempotency_key = p ->> 'idempotency_key';
    if found then
      return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number, 'created', false);
    end if;
    raise;
  end;

  return jsonb_build_object('order_id', v_order_id, 'order_number', v_number, 'created', true);
end $$;

-- Releases a coupon redemption (used when an order is cancelled).
create or replace function public.release_coupon(p_order_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_coupon uuid;
begin
  delete from public.coupon_redemptions where order_id = p_order_id returning coupon_id into v_coupon;
  if v_coupon is not null then
    update public.coupons set used_count = greatest(used_count - 1, 0) where id = v_coupon;
  end if;
end $$;

-- Staff-only status change with server-side transition validation and history.
create or replace function public.admin_set_order_status(p_order_id uuid, p_to public.order_status, p_note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders%rowtype;
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;
  if not public.order_transition_allowed(v_order.status, p_to, v_order.fulfilment) then
    raise exception 'INVALID_TRANSITION';
  end if;
  if p_to = 'confirmed' and v_order.payment_method = 'online' and v_order.payment_status <> 'paid' then
    raise exception 'PAYMENT_PENDING';
  end if;

  update public.orders set
    status = p_to,
    cancel_reason = case when p_to = 'cancelled' then left(p_note, 300) else cancel_reason end,
    payment_status = case
      when p_to in ('delivered', 'collected') and payment_method = 'cod' then 'paid'::public.payment_status
      when p_to = 'cancelled' and payment_status = 'pending' then 'failed'::public.payment_status
      else payment_status end
  where id = p_order_id;

  if p_to in ('delivered', 'collected') and v_order.payment_method = 'cod' then
    update public.payments set status = 'paid' where order_id = p_order_id and provider = 'cod';
  end if;
  if p_to = 'cancelled' then
    perform public.release_coupon(p_order_id);
  end if;

  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
  values (p_order_id, v_order.status, p_to, left(p_note, 300), auth.uid());

  insert into public.audit_logs (actor_id, action, entity, entity_id, changes)
  values (auth.uid(), 'status_change', 'orders', v_order.order_number,
    jsonb_build_object('status', jsonb_build_object('from', v_order.status, 'to', p_to), 'note', p_note));
end $$;

-- Records a payment result. Idempotent: a paid payment is never downgraded. Service role only.
create or replace function public.record_payment(
  p_order_id uuid, p_provider_order_id text, p_provider_payment_id text, p_status public.payment_status, p_reason text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;
  if v_order.payment_status in ('paid', 'refunded') then
    return jsonb_build_object('changed', false, 'payment_status', v_order.payment_status);
  end if;
  if v_order.status = 'cancelled' and p_status = 'paid' then
    -- Paid after cancellation: record it so staff can refund.
    update public.payments set status = 'paid', provider_payment_id = coalesce(p_provider_payment_id, provider_payment_id)
    where order_id = p_order_id and provider_order_id = p_provider_order_id;
    update public.orders set payment_status = 'paid', internal_notes = coalesce(internal_notes || E'\n', '') || 'Payment received after cancellation: refund required.'
    where id = p_order_id;
    return jsonb_build_object('changed', true, 'payment_status', 'paid', 'needs_refund', true);
  end if;

  update public.payments set
    status = p_status,
    provider_payment_id = coalesce(p_provider_payment_id, provider_payment_id),
    failure_reason = left(p_reason, 300)
  where order_id = p_order_id and provider_order_id = p_provider_order_id;

  update public.orders set payment_status = p_status where id = p_order_id;
  return jsonb_build_object('changed', true, 'payment_status', p_status);
end $$;

-- ---------------------------------------------------------------------------
-- Content publishing
-- ---------------------------------------------------------------------------
create or replace function public.admin_publish_block(p_key text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_rev public.content_revisions%rowtype;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  select * into v_rev from public.content_revisions where block_key = p_key and status = 'draft' for update;
  if not found then
    raise exception 'NO_DRAFT';
  end if;
  update public.content_revisions set status = 'superseded' where block_key = p_key and status = 'published';
  update public.content_revisions set status = 'published' where id = v_rev.id;
  update public.content_blocks set data = v_rev.data, style = v_rev.style, published_at = now(), updated_by = auth.uid()
  where key = p_key;
end $$;

-- ---------------------------------------------------------------------------
-- Admin reporting
-- Revenue = paid orders that were delivered or collected. Volume = all non-cancelled orders.
-- Days are grouped in Asia/Kolkata.
-- ---------------------------------------------------------------------------
create or replace function public.admin_report(p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v jsonb;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  with o as (
    select * from public.orders where created_at >= p_from and created_at < p_to
  ),
  completed as (
    select * from o where payment_status = 'paid' and status in ('delivered', 'collected')
  )
  select jsonb_build_object(
    'total_orders', (select count(*) from o),
    'active_orders', (select count(*) from o where status not in ('delivered', 'collected', 'cancelled')),
    'completed_orders', (select count(*) from o where status in ('delivered', 'collected')),
    'cancelled_orders', (select count(*) from o where status = 'cancelled'),
    'revenue_paise', (select coalesce(sum(total_paise), 0) from completed),
    'avg_order_paise', (select coalesce(round(avg(total_paise)), 0) from completed),
    'daily', coalesce((
      select jsonb_agg(d order by d ->> 'day') from (
        select jsonb_build_object(
          'day', to_char((created_at at time zone 'Asia/Kolkata')::date, 'YYYY-MM-DD'),
          'orders', count(*) filter (where status <> 'cancelled'),
          'revenue_paise', coalesce(sum(total_paise) filter (where payment_status = 'paid' and status in ('delivered', 'collected')), 0)
        ) d
        from o group by (created_at at time zone 'Asia/Kolkata')::date
      ) x), '[]'::jsonb),
    'top_products', coalesce((
      select jsonb_agg(t) from (
        select i.name, sum(i.quantity)::int as quantity, sum(i.line_total_paise)::int as revenue_paise
        from public.order_items i join completed c on c.id = i.order_id
        group by i.name order by sum(i.quantity) desc limit 10
      ) t), '[]'::jsonb),
    'by_category', coalesce((
      select jsonb_agg(t) from (
        select coalesce(i.category_name, 'Meal combos') as category, sum(i.line_total_paise)::int as revenue_paise
        from public.order_items i join completed c on c.id = i.order_id
        group by 1 order by 2 desc
      ) t), '[]'::jsonb),
    'payment_methods', coalesce((
      select jsonb_agg(t) from (
        select payment_method as method, count(*)::int as orders from o where status <> 'cancelled' group by 1
      ) t), '[]'::jsonb),
    'coupons', coalesce((
      select jsonb_agg(t) from (
        select coupon_code as code, count(*)::int as uses, sum(discount_paise)::int as discount_paise
        from o where coupon_code is not null and status <> 'cancelled' group by 1 order by 2 desc
      ) t), '[]'::jsonb),
    'cancellations', coalesce((
      select jsonb_agg(t) from (
        select coalesce(nullif(cancel_reason, ''), 'No reason given') as reason, count(*)::int as orders
        from o where status = 'cancelled' group by 1 order by 2 desc limit 10
      ) t), '[]'::jsonb)
  ) into v;
  return v;
end $$;

create or replace function public.admin_list_customers(p_search text default null, p_limit int default 50, p_offset int default 0)
returns table (
  id uuid, email text, full_name text, phone text, status text, created_at timestamptz,
  order_count bigint, spent_paise bigint, last_order_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return query
    select p.id, u.email::text, p.full_name, p.phone, p.status, p.created_at,
      count(o.id), coalesce(sum(o.total_paise) filter (where o.payment_status = 'paid'), 0)::bigint, max(o.created_at)
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.orders o on o.user_id = p.id
    where p_search is null or p_search = ''
       or u.email ilike '%' || p_search || '%'
       or p.full_name ilike '%' || p_search || '%'
       or p.phone ilike '%' || p_search || '%'
    group by p.id, u.email
    order by p.created_at desc
    limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end $$;
