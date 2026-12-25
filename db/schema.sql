-- NEXORA schema for Neon Postgres. Safe to run more than once: npm run db:setup
-- Only the server holds the connection string, so browsers never reach these tables.

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- Holds a hash of each session token, never the token itself.
create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_user on sessions (user_id);
create index if not exists sessions_expiry on sessions (expires_at);

create table if not exists shopper_state (
  user_id uuid primary key references users (id) on delete cascade,
  cart jsonb not null default '[]'::jsonb,
  code text,
  wishlist jsonb not null default '[]'::jsonb,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Guest orders have no user_id. guest_hash lets the same browser claim them on sign-in.
create table if not exists orders (
  id text primary key,
  user_id uuid references users (id) on delete cascade,
  guest_hash text,
  item_count integer not null check (item_count > 0),
  total integer not null check (total >= 0),
  payload jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists orders_user_created on orders (user_id, created_at desc);
create index if not exists orders_guest on orders (guest_hash) where guest_hash is not null;

create table if not exists newsletter_subscribers (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text primary key,
  count integer not null,
  resets_at timestamptz not null
);
create index if not exists rate_limits_expiry on rate_limits (resets_at);
