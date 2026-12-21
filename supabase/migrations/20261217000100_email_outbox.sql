-- Tadka Tales: a record of every order email, sent or not.
-- Without an email provider key the app still writes here, so admins can read what customers and
-- the kitchen would have received.

create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders (id) on delete set null,
  kind text not null check (kind in ('customer', 'kitchen')),
  to_address text not null check (char_length(to_address) <= 200),
  subject text not null check (char_length(subject) <= 300),
  body text not null check (char_length(body) <= 10000),
  status text not null check (status in ('sent', 'failed', 'not_sent')),
  error text check (char_length(error) <= 300),
  created_at timestamptz not null default now()
);
create index email_outbox_created_idx on public.email_outbox (created_at desc);

-- Written only by the service role; admins can read it. Customer addresses are personal data.
alter table public.email_outbox enable row level security;
revoke all on public.email_outbox from anon, authenticated;
grant select on public.email_outbox to authenticated;
create policy "email outbox admin read" on public.email_outbox for select to authenticated using (public.is_admin());
