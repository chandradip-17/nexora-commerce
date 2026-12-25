-- NEXORA schema. Run once in the Supabase SQL editor.
-- Every table has row level security: shoppers can only reach their own rows.

create table if not exists public.shopper_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  wishlist jsonb not null default '[]'::jsonb,
  cart jsonb not null default '[]'::jsonb,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists orders_user_created on public.orders (user_id, created_at desc);

create table if not exists public.newsletter (
  email text primary key check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now()
);

alter table public.shopper_state enable row level security;
alter table public.orders enable row level security;
alter table public.newsletter enable row level security;

create policy "read own state" on public.shopper_state for select using (auth.uid() = user_id);
create policy "create own state" on public.shopper_state for insert with check (auth.uid() = user_id);
create policy "update own state" on public.shopper_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "read own orders" on public.orders for select using (auth.uid() = user_id);
-- Orders are demo records with no payment attached. Before taking real money,
-- replace this policy with a server-only insert using the service role key.
create policy "create own orders" on public.orders for insert with check (auth.uid() = user_id);

-- Anyone may subscribe. Nobody can read the list through the public API.
create policy "subscribe" on public.newsletter for insert with check (true);
