-- 024-shop-customer-reviews.sql: one customer-authored review per shop.
-- Apply after 007-shops-review.sql. The server accesses this table via DATABASE_URL.

create table if not exists shop_reviews (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  customer_id uuid not null references users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  review_text text not null check (length(trim(review_text)) between 1 and 1000),
  created_at timestamptz not null default now(),
  unique (shop_id, customer_id)
);

create index if not exists shop_reviews_shop_created_idx
  on shop_reviews (shop_id, created_at desc);

alter table shop_reviews enable row level security;
