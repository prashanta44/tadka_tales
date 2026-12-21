-- Tadka Tales: grants and Row Level Security.
-- Principle: start from nothing, grant only what each role needs, and let RLS decide rows.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Role helpers are safe to call (they only describe the caller).
grant execute on function public.current_role_name(), public.is_staff(), public.is_admin(), public.is_owner() to anon, authenticated;
grant execute on function public.order_transition_allowed(public.order_status, public.order_status, public.fulfilment_type) to anon, authenticated;
-- Staff RPCs check the role themselves.
grant execute on function public.admin_set_order_status(uuid, public.order_status, text) to authenticated;
grant execute on function public.admin_publish_block(text) to authenticated;
grant execute on function public.admin_report(timestamptz, timestamptz) to authenticated;
grant execute on function public.admin_list_customers(text, int, int) to authenticated;
-- create_order, record_payment, release_coupon and rate_limit_hit stay service-role only.
grant execute on function public.create_order(jsonb), public.record_payment(uuid, text, text, public.payment_status, text),
  public.release_coupon(uuid), public.rate_limit_hit(text, int, int) to service_role;

-- ---------------------------------------------------------------------------
-- Public catalogue (read for everyone, write for admins)
-- ---------------------------------------------------------------------------
grant select on public.categories, public.products, public.modifier_groups, public.modifier_options,
  public.product_modifier_groups, public.meal_combos, public.meal_combo_items, public.delivery_zones,
  public.content_blocks, public.site_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.modifier_groups, public.modifier_options,
  public.product_modifier_groups, public.meal_combos, public.meal_combo_items, public.delivery_zones,
  public.content_blocks, public.site_settings, public.coupons, public.media_assets to authenticated;

create policy "categories readable" on public.categories for select using (is_active or public.is_admin());
create policy "categories admin write" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "products readable" on public.products for select using (archived_at is null or public.is_staff());
create policy "products admin write" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "modifier groups readable" on public.modifier_groups for select using (true);
create policy "modifier groups admin write" on public.modifier_groups for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "modifier options readable" on public.modifier_options for select using (true);
create policy "modifier options admin write" on public.modifier_options for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "product modifier groups readable" on public.product_modifier_groups for select using (true);
create policy "product modifier groups admin write" on public.product_modifier_groups for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "combos readable" on public.meal_combos for select using (is_active or public.is_admin());
create policy "combos admin write" on public.meal_combos for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "combo items readable" on public.meal_combo_items for select using (true);
create policy "combo items admin write" on public.meal_combo_items for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "zones readable" on public.delivery_zones for select using (is_active or public.is_admin());
create policy "zones admin write" on public.delivery_zones for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "content readable" on public.content_blocks for select using (true);
create policy "content admin write" on public.content_blocks for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- The security settings row is not public.
create policy "settings readable" on public.site_settings for select using (key <> 'security' or public.is_admin());
create policy "settings admin write" on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Admin-only data
-- ---------------------------------------------------------------------------
grant select on public.coupons, public.coupon_redemptions, public.content_revisions, public.media_assets,
  public.audit_logs, public.user_roles, public.contact_enquiries, public.payments, public.order_status_history to authenticated;
grant insert, update, delete on public.content_revisions to authenticated;
grant update, delete on public.contact_enquiries to authenticated;

create policy "coupons admin" on public.coupons for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "coupon redemptions admin read" on public.coupon_redemptions for select to authenticated using (public.is_admin());
create policy "revisions admin" on public.content_revisions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "media readable by staff" on public.media_assets for select to authenticated using (public.is_staff());
create policy "media admin write" on public.media_assets for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- Audit logs: read for admins, no write policy for anyone (triggers write as definer).
create policy "audit admin read" on public.audit_logs for select to authenticated using (public.is_admin());
-- Roles: a user may see their own role; only owners see all. Writes happen via the service role.
create policy "roles self or owner read" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.is_owner());
create policy "enquiries staff read" on public.contact_enquiries for select to authenticated using (public.is_staff());
create policy "enquiries staff update" on public.contact_enquiries for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "enquiries admin delete" on public.contact_enquiries for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Customers
-- ---------------------------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant update (status) on public.profiles to authenticated;
create policy "profile self read" on public.profiles for select to authenticated using (id = auth.uid() or public.is_staff());
create policy "profile self update" on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
-- Only admins may change status; enforced by trigger because column grants are per role, not per user.
create or replace function public.guard_profile_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status and not public.is_admin() and auth.role() <> 'service_role' then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger guard_profile_status before update on public.profiles
  for each row execute function public.guard_profile_status();

grant select, insert, update, delete on public.addresses to authenticated;
create policy "addresses own" on public.addresses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "addresses staff read" on public.addresses for select to authenticated using (public.is_staff());

-- ---------------------------------------------------------------------------
-- Orders: created only by the server (service role). Customers read their own.
-- Staff may update notes and prep time; status changes go through admin_set_order_status.
-- ---------------------------------------------------------------------------
grant select on public.orders, public.order_items to authenticated;
grant update (internal_notes, prep_minutes, eta_minutes) on public.orders to authenticated;

create policy "orders own or staff read" on public.orders for select to authenticated
  using (user_id = auth.uid() or public.is_staff());
create policy "orders staff update" on public.orders for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "order items own or staff read" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff())));
create policy "status history own or staff read" on public.order_status_history for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff())));
create policy "payments staff read" on public.payments for select to authenticated using (public.is_staff());

-- Never expose the guest access-token hash to the API.
revoke select on public.orders from authenticated;
grant select (id, order_number, user_id, status, payment_method, payment_status, fulfilment, customer_name, customer_phone,
  customer_email, address, delivery_instructions, subtotal_paise, discount_paise, delivery_fee_paise, tax_paise, total_paise,
  coupon_id, coupon_code, prep_minutes, eta_minutes, internal_notes, cancel_reason, created_at, updated_at)
  on public.orders to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: public-read media bucket, admin-only writes. Validation also happens in the app.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "media admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());
create policy "media admin update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());
create policy "media admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());
