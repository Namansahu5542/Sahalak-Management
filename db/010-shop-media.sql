-- 010-shop-media.sql: owner-managed public gallery. Apply after 009-shop-edit-audit.sql.
-- Additive and safe to rerun. The shop-media Storage bucket is provisioned separately.
create table if not exists shop_media (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  kind text not null check (kind in ('image', 'video')),
  storage_path text not null unique,
  url text not null,
  content_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists shop_media_shop_order_idx on shop_media (shop_id, sort_order, created_at);
alter table shop_media enable row level security;
