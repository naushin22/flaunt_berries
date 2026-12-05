create table if not exists public.fashion_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  request_reference text not null unique,
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  shipping_address jsonb not null check (jsonb_typeof(shipping_address) = 'object'),
  subtotal integer not null check (subtotal >= 0),
  shipping integer not null check (shipping >= 0),
  tax integer not null check (tax >= 0),
  total integer not null check (total >= 0),
  status text not null default 'awaiting_confirmation'
    check (status in ('awaiting_confirmation', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists fashion_orders_user_created_idx
  on public.fashion_orders (user_id, created_at desc);

alter table public.fashion_orders enable row level security;

revoke all on public.fashion_orders from anon, authenticated;
grant select, insert on public.fashion_orders to authenticated;

drop policy if exists "Users can view their own fashion orders" on public.fashion_orders;
create policy "Users can view their own fashion orders"
  on public.fashion_orders
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can submit their own fashion orders" on public.fashion_orders;
create policy "Users can submit their own fashion orders"
  on public.fashion_orders
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and status = 'awaiting_confirmation'
  );
