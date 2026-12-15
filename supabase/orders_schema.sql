-- MuscleBuddy Orders, Order Items, UPI Payments, Approval Tokens & Email Notifications Schema
-- Run this in your Supabase SQL Editor.

create sequence if not exists public.order_number_seq start 1001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null default ('MB-' || nextval('public.order_number_seq')::text),
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_name text not null,
  customer_email text,
  customer_phone text not null,
  delivery_address text,
  landmark text,
  order_instructions text,
  order_type text not null check (order_type in ('pickup', 'delivery')),
  subtotal numeric(10, 2) not null,
  delivery_charge numeric(10, 2) not null default 0,
  total_amount numeric(10, 2) not null,
  order_status text not null default 'PENDING_PAYMENT',
  payment_status text not null default 'NOT_SUBMITTED',
  rejection_reason text,
  approved_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz,
  rejected_at timestamptz
);

-- Ensure columns & constraints exist when upgrading an existing orders table
alter table public.orders
  add column if not exists customer_email text;

alter table public.orders
  add column if not exists payment_status text not null default 'NOT_SUBMITTED';

alter table public.orders
  drop constraint if exists orders_order_status_check;

alter table public.orders
  add constraint orders_order_status_check check (
    order_status in (
      'PENDING_PAYMENT',
      'PAYMENT_REVIEW',
      'PENDING',
      'APPROVED',
      'REJECTED',
      'PREPARING',
      'READY',
      'READY_FOR_PICKUP',
      'OUT_FOR_DELIVERY',
      'COMPLETED',
      'DELIVERED',
      'CANCELLED'
    )
  );

alter table public.orders
  drop constraint if exists orders_payment_status_check;

alter table public.orders
  add constraint orders_payment_status_check check (
    payment_status in (
      'NOT_SUBMITTED',
      'SUBMITTED',
      'VERIFIED',
      'REJECTED'
    )
  );

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  product_variant text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10, 2) not null,
  item_total numeric(10, 2) not null,
  customizations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- UPI QR Payment Submissions
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_name text not null,
  customer_phone text not null,
  amount numeric(10, 2) not null,
  payment_method text not null default 'UPI_QR',
  utr_number text not null,
  payment_timestamp timestamptz not null,
  screenshot_path text,
  verification_status text not null default 'SUBMITTED' check (
    verification_status in ('NOT_SUBMITTED', 'SUBMITTED', 'VERIFIED', 'REJECTED')
  ),
  verified_at timestamptz,
  verified_by text,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent duplicate active payment submissions for the same order unless previous was REJECTED
create unique index if not exists uq_payments_active_order
  on public.payments(order_id)
  where verification_status in ('SUBMITTED', 'VERIFIED');

create index if not exists idx_payments_order_id_created_at
  on public.payments(order_id, created_at desc);

create index if not exists idx_payments_user_id
  on public.payments(user_id);

-- Single-use hashed approval/rejection tokens for Gmail action links
create table if not exists public.order_approval_tokens (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  token_hash text not null unique,
  action text not null check (action in ('APPROVE', 'REJECT')),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- Email delivery audit & idempotency log
create table if not exists public.email_notifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  recipient_email text not null,
  notification_type text not null check (
    notification_type in (
      'ADMIN_NEW_ORDER',
      'CUSTOMER_ORDER_RECEIVED',
      'CUSTOMER_ORDER_APPROVED',
      'CUSTOMER_ORDER_REJECTED',
      'CUSTOMER_ORDER_DELIVERED'
    )
  ),
  delivery_status text not null default 'PENDING' check (
    delivery_status in ('PENDING', 'SENT', 'FAILED')
  ),
  error_message text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

alter table public.email_notifications
  drop constraint if exists email_notifications_notification_type_check;

alter table public.email_notifications
  add constraint email_notifications_notification_type_check check (
    notification_type in (
      'ADMIN_NEW_ORDER',
      'CUSTOMER_ORDER_RECEIVED',
      'CUSTOMER_ORDER_APPROVED',
      'CUSTOMER_ORDER_REJECTED',
      'CUSTOMER_ORDER_DELIVERED'
    )
  );

-- Indexes & Constraints
create index if not exists idx_orders_user_id_created_at
  on public.orders(user_id, created_at desc);

create index if not exists idx_order_items_order_id
  on public.order_items(order_id);

create index if not exists idx_order_approval_tokens_order_id
  on public.order_approval_tokens(order_id);

create index if not exists idx_order_approval_tokens_expires_at
  on public.order_approval_tokens(expires_at);

create index if not exists idx_email_notifications_order_id
  on public.email_notifications(order_id);

-- Prevent duplicate SENT notifications for the same order event
create unique index if not exists uq_email_notifications_sent_once
  on public.email_notifications(order_id, notification_type)
  where delivery_status = 'SENT';

-- Automatically maintain updated_at on public.orders and public.payments
create or replace function public.set_orders_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row
  execute function public.set_orders_updated_at();

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at
  before update on public.payments
  for each row
  execute function public.set_orders_updated_at();

-- Atomic, idempotent order & payment approval/rejection RPC (service_role only)
create or replace function public.process_order_approval_token(
  p_order_id uuid,
  p_token_hash text,
  p_action text,
  p_actor text default 'gmail_owner_confirmation',
  p_rejection_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token public.order_approval_tokens%rowtype;
  v_order public.orders%rowtype;
  v_now timestamptz := now();
  v_next_order_status text;
  v_next_payment_status text;
  v_clean_reason text;
begin
  if p_action not in ('APPROVE', 'REJECT') then
    return jsonb_build_object(
      'ok', false,
      'status_code', 400,
      'message', 'Invalid order action.'
    );
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'status_code', 404,
      'message', 'Order not found.'
    );
  end if;

  select * into v_token
  from public.order_approval_tokens
  where order_id = p_order_id
    and token_hash = p_token_hash
    and action = p_action
  for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'status_code', 403,
      'message', 'Invalid approval token for this order.'
    );
  end if;

  if v_order.order_status not in ('PENDING', 'PAYMENT_REVIEW') then
    return jsonb_build_object(
      'ok', false,
      'status_code', 409,
      'order_status', v_order.order_status,
      'order_number', v_order.order_number,
      'message', format('Order %s is already %s.', v_order.order_number, v_order.order_status)
    );
  end if;

  if v_token.used_at is not null then
    return jsonb_build_object(
      'ok', false,
      'status_code', 409,
      'order_status', v_order.order_status,
      'order_number', v_order.order_number,
      'message', 'This approval link has already been used.'
    );
  end if;

  if v_token.expires_at <= v_now then
    return jsonb_build_object(
      'ok', false,
      'status_code', 410,
      'order_status', v_order.order_status,
      'order_number', v_order.order_number,
      'message', 'This approval link has expired.'
    );
  end if;

  -- Mark all unused tokens for this order as used so neither link can be replayed
  update public.order_approval_tokens
  set used_at = v_now
  where order_id = p_order_id
    and used_at is null;

  v_next_order_status := case when p_action = 'APPROVE' then 'APPROVED' else 'REJECTED' end;
  v_next_payment_status := case when p_action = 'APPROVE' then 'VERIFIED' else 'REJECTED' end;
  v_clean_reason := nullif(trim(coalesce(p_rejection_reason, '')), '');

  update public.orders
  set
    order_status = v_next_order_status,
    payment_status = v_next_payment_status,
    approved_at = case when p_action = 'APPROVE' then v_now else approved_at end,
    rejected_at = case when p_action = 'REJECT' then v_now else rejected_at end,
    approved_by = p_actor,
    rejection_reason = case
      when p_action = 'REJECT' and v_clean_reason is not null then v_clean_reason
      else rejection_reason
    end,
    updated_at = v_now
  where id = p_order_id;

  update public.payments
  set
    verification_status = v_next_payment_status,
    verified_at = v_now,
    verified_by = p_actor,
    rejection_reason = case
      when p_action = 'REJECT' and v_clean_reason is not null then v_clean_reason
      else rejection_reason
    end,
    updated_at = v_now
  where id = (
    select id
    from public.payments
    where order_id = p_order_id
      and verification_status = 'SUBMITTED'
    order by created_at desc
    limit 1
  );

  return jsonb_build_object(
    'ok', true,
    'status_code', 200,
    'order_status', v_next_order_status,
    'payment_status', v_next_payment_status,
    'order_number', v_order.order_number,
    'message', format('Order %s has been %s.', v_order.order_number, v_next_order_status)
  );
end;
$$;

-- Row Level Security (RLS)
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.order_approval_tokens enable row level security;
alter table public.email_notifications enable row level security;

-- Customers can only view their own orders (cannot insert/update/delete directly)
drop policy if exists "Customers can view own orders" on public.orders;
create policy "Customers can view own orders"
  on public.orders
  for select
  using (auth.uid() = user_id);

-- Customers can only view items belonging to their own orders
drop policy if exists "Customers can view own order items" on public.order_items;
create policy "Customers can view own order items"
  on public.order_items
  for select
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.user_id = auth.uid()
    )
  );

-- Customers can only view their own payment submissions (never mark as VERIFIED)
drop policy if exists "Customers can view own payments" on public.payments;
create policy "Customers can view own payments"
  on public.payments
  for select
  using (auth.uid() = user_id);

-- Explicit PostgreSQL role grants
grant usage on schema public to anon, authenticated, service_role;
grant usage, select on sequence public.order_number_seq to authenticated, service_role;
grant all on table public.orders to service_role;
grant all on table public.order_items to service_role;
grant all on table public.payments to service_role;
grant all on table public.order_approval_tokens to service_role;
grant all on table public.email_notifications to service_role;
grant select on table public.orders to authenticated;
grant select on table public.order_items to authenticated;
grant select on table public.payments to authenticated;
revoke all on function public.process_order_approval_token(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.process_order_approval_token(uuid, text, text, text, text) to service_role;

-- Private Storage Bucket for optional UPI payment screenshots
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-screenshots',
  'payment-screenshots',
  false,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Enable Supabase Realtime on public.orders and public.payments
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'payments'
  ) then
    alter publication supabase_realtime add table public.payments;
  end if;
end $$;

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
