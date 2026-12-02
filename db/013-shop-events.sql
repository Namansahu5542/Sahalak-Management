-- 013-shop-events.sql: privacy-safe aggregate interaction events; raw IP addresses are never stored.
-- Additive and safe to rerun. Apply after 012-shop-open-state.sql.
create table if not exists shop_events (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  kind text not null check (kind in ('view','navigate','search')),
  created_at timestamptz not null default now()
);
create index if not exists shop_events_shop_kind_time_idx on shop_events (shop_id, kind, created_at);
alter table shop_events enable row level security;

-- Rate-limit repeats with a keyed digest; never retain the source IP address.
create table if not exists shop_event_limits (
  shop_id uuid not null references shops(id) on delete cascade,
  rate_key text not null,
  last_event_at timestamptz not null,
  primary key (shop_id, rate_key)
);
create index if not exists shop_event_limits_last_event_idx on shop_event_limits (last_event_at);
alter table shop_event_limits enable row level security;
