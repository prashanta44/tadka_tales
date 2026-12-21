-- Tadka Tales: core schema
-- Money is stored as integer paise everywhere (₹1 = 100 paise).

create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('owner', 'admin', 'staff');
create type public.order_status as enum (
  'placed', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'collected', 'cancelled'
);
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');
create type public.payment_method as enum ('cod', 'online');
create type public.fulfilment_type as enum ('delivery', 'pickup');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Settings (needed by role helpers)
-- ---------------------------------------------------------------------------
create table public.site_settings (
  key text primary key check (key ~ '^[a-z_]{2,40}$'),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

-- ---------------------------------------------------------------------------
-- Identity
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Role assignments are written only by the service role (provisioning script) or an owner.
create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Returns the caller's staff role, or null. Never trusts user metadata.
-- When security.require_admin_mfa is true, the session must be aal2.
create or replace function public.current_role_name() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select r.role
  from public.user_roles r
  where r.user_id = auth.uid()
    and (
      not coalesce((select (s.value ->> 'require_admin_mfa')::boolean from public.site_settings s where s.key = 'security'), false)
      or coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    );
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.current_role_name() is not null;
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.current_role_name() in ('owner', 'admin');
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.current_role_name() = 'owner';
$$;

-- Profile row for every new auth user. Metadata is only used for the display name.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 120))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Home' check (char_length(label) between 1 and 30),
  recipient_name text not null check (char_length(recipient_name) between 2 and 80),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  line1 text not null check (char_length(line1) between 3 and 160),
  line2 text check (char_length(line2) <= 160),
  landmark text check (char_length(landmark) <= 100),
  city text not null check (char_length(city) between 2 and 60),
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 60),
  description text check (char_length(description) <= 300),
  image_url text,
  art text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null check (char_length(name) between 2 and 80),
  short_description text not null default '' check (char_length(short_description) <= 160),
  description text not null default '' check (char_length(description) <= 1200),
  cuisine text not null check (cuisine in ('north_indian', 'south_indian', 'pan_indian')),
  is_veg boolean not null,
  spice_level smallint not null default 1 check (spice_level between 0 and 3),
  serving_size text not null default '' check (char_length(serving_size) <= 60),
  ingredients text[] not null default '{}',
  allergens text[] not null default '{}',
  prep_minutes int not null default 20 check (prep_minutes between 1 and 180),
  price_paise int not null check (price_paise > 0 and price_paise <= 10000000),
  compare_at_paise int check (compare_at_paise is null or compare_at_paise > price_paise),
  image_url text,
  image_alt text check (char_length(image_alt) <= 200),
  art text,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_new boolean not null default false,
  sort_order int not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category_id) where archived_at is null;
create index products_featured_idx on public.products (is_featured) where archived_at is null;

create table public.modifier_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  kind text not null default 'addon' check (kind in ('addon', 'choice', 'spice')),
  min_select int not null default 0 check (min_select >= 0),
  max_select int not null default 1 check (max_select >= 1),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (max_select >= min_select)
);

create table public.modifier_options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.modifier_groups (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  price_paise int not null default 0 check (price_paise between 0 and 1000000),
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index modifier_options_group_idx on public.modifier_options (group_id);

create table public.product_modifier_groups (
  product_id uuid not null references public.products (id) on delete cascade,
  group_id uuid not null references public.modifier_groups (id) on delete cascade,
  sort_order int not null default 0,
  primary key (product_id, group_id)
);
create index pmg_group_idx on public.product_modifier_groups (group_id);

-- Build-your-meal combos: the customer picks exactly one product for each slot the combo defines.
create table public.meal_combos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 400),
  discount_type text not null default 'percent' check (discount_type in ('percent', 'fixed')),
  discount_value int not null default 0 check (discount_value >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_type <> 'percent' or discount_value <= 50)
);

create table public.meal_combo_items (
  combo_id uuid not null references public.meal_combos (id) on delete cascade,
  slot text not null check (slot in ('main', 'bread_rice', 'side', 'beverage', 'dessert')),
  product_id uuid not null references public.products (id) on delete cascade,
  primary key (combo_id, slot, product_id)
);
create index meal_combo_items_product_idx on public.meal_combo_items (product_id);

-- ---------------------------------------------------------------------------
-- Promotions and delivery
-- ---------------------------------------------------------------------------
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code extensions.citext not null unique check (code ~ '^[A-Za-z0-9]{3,20}$'),
  description text not null default '' check (char_length(description) <= 200),
  discount_type text not null check (discount_type in ('percent', 'fixed', 'free_delivery')),
  discount_value int not null default 0 check (discount_value >= 0),
  min_order_paise int not null default 0 check (min_order_paise >= 0),
  max_discount_paise int check (max_discount_paise is null or max_discount_paise > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit int check (usage_limit is null or usage_limit > 0),
  per_customer_limit int check (per_customer_limit is null or per_customer_limit > 0),
  product_ids uuid[],
  is_active boolean not null default true,
  used_count int not null default 0 check (used_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_type <> 'percent' or discount_value between 1 and 90),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  pincode text not null unique check (pincode ~ '^[1-9][0-9]{5}$'),
  area_name text not null check (char_length(area_name) between 2 and 80),
  delivery_fee_paise int check (delivery_fee_paise is null or delivery_fee_paise >= 0),
  eta_minutes int not null default 40 check (eta_minutes between 5 and 240),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  access_token_hash text not null,
  idempotency_key text not null unique check (char_length(idempotency_key) between 16 and 64),
  status public.order_status not null default 'placed',
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'pending',
  fulfilment public.fulfilment_type not null,
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  customer_phone text not null check (customer_phone ~ '^[6-9][0-9]{9}$'),
  customer_email text check (customer_email is null or char_length(customer_email) <= 200),
  address jsonb,
  delivery_instructions text check (char_length(delivery_instructions) <= 300),
  subtotal_paise int not null check (subtotal_paise >= 0),
  discount_paise int not null default 0 check (discount_paise >= 0),
  delivery_fee_paise int not null default 0 check (delivery_fee_paise >= 0),
  tax_paise int not null default 0 check (tax_paise >= 0),
  total_paise int not null check (total_paise >= 0),
  coupon_id uuid references public.coupons (id) on delete set null,
  coupon_code text,
  prep_minutes int not null default 25 check (prep_minutes between 1 and 240),
  eta_minutes int not null default 45 check (eta_minutes between 1 and 360),
  internal_notes text check (char_length(internal_notes) <= 2000),
  cancel_reason text check (char_length(cancel_reason) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total_paise = subtotal_paise - discount_paise + delivery_fee_paise + tax_paise),
  check (fulfilment = 'pickup' or address is not null)
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index orders_phone_idx on public.orders (customer_phone);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  combo_id uuid references public.meal_combos (id) on delete set null,
  name text not null,
  is_veg boolean not null default true,
  unit_price_paise int not null check (unit_price_paise >= 0),
  quantity int not null check (quantity between 1 and 50),
  -- Immutable snapshot of chosen modifiers / combo picks: [{"group": "...", "name": "...", "price_paise": 0}]
  modifiers jsonb not null default '[]'::jsonb,
  notes text check (char_length(notes) <= 200),
  line_total_paise int not null check (line_total_paise >= 0),
  category_name text
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  note text check (char_length(note) <= 300),
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index osh_order_idx on public.order_status_history (order_id, created_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null check (provider in ('razorpay', 'cod')),
  provider_order_id text unique,
  provider_payment_id text unique,
  provider_refund_id text unique,
  amount_paise int not null check (amount_paise >= 0),
  status public.payment_status not null default 'pending',
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

-- Webhook de-duplication.
create table public.payment_events (
  event_id text primary key,
  event_type text not null,
  received_at timestamptz not null default now()
);

create table public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  order_id uuid not null unique references public.orders (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  customer_phone text not null,
  discount_paise int not null,
  created_at timestamptz not null default now()
);
create index coupon_redemptions_coupon_idx on public.coupon_redemptions (coupon_id, customer_phone);

-- ---------------------------------------------------------------------------
-- Content
-- ---------------------------------------------------------------------------
-- Published content. Drafts live in content_revisions.
create table public.content_blocks (
  key text primary key check (key ~ '^[a-z]+\.[a-z_]+$'),
  page text not null check (page in ('home', 'about', 'faq', 'contact', 'legal', 'global')),
  position int not null default 0,
  enabled boolean not null default true,
  style text not null default 'default' check (style ~ '^[a-z_]{2,30}$'),
  data jsonb not null default '{}'::jsonb,
  published_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  block_key text not null references public.content_blocks (key) on delete cascade,
  data jsonb not null,
  style text not null default 'default',
  status text not null check (status in ('draft', 'published', 'superseded')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index content_revisions_block_idx on public.content_revisions (block_key, created_at desc);
create unique index content_revisions_one_draft on public.content_revisions (block_key) where status = 'draft';

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  url text not null,
  alt text not null default '' check (char_length(alt) <= 200),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp', 'image/avif')),
  size_bytes int not null check (size_bytes > 0 and size_bytes <= 5242880),
  width int,
  height int,
  kind text not null default 'general' check (kind in ('product', 'ingredient', 'banner', 'mascot', 'logo', 'general')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.contact_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) <= 200),
  phone text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  message text not null check (char_length(message) between 10 and 2000),
  status text not null default 'new' check (status in ('new', 'resolved')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Security plumbing
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  changes jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id);

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count int not null default 0
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['profiles','addresses','categories','products','modifier_groups','modifier_options',
    'meal_combos','coupons','delivery_zones','orders','payments','content_blocks','site_settings'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;
