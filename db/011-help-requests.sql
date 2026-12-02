-- 011-help-requests.sql: owner staffing requests (no worker matching yet).
-- Additive and safe to rerun. Apply after 010-shop-media.sql.
create table if not exists help_requests (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  role text not null check (role in ('Shop assistant','Cashier','Delivery helper','Stock handler')),
  workers_needed smallint not null check (workers_needed between 1 and 10),
  shift_date date not null,
  start_time time not null,
  end_time time not null,
  pay_inr integer not null check (pay_inr >= 0),
  note text not null default '' check (length(note) <= 200),
  status text not null default 'open' check (status in ('open','closed','filled')),
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);
create index if not exists help_requests_shop_status_created_idx on help_requests (shop_id, status, created_at desc);
alter table help_requests enable row level security;
