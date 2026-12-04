-- 015-worker-preferences.sql
-- Approved workers' matching preferences. Additive and safe to re-run.
-- Requires db/006-market.sql, db/011-help-requests.sql, and db/014-worker-profiles.sql.
-- Apply manually to the intended database; this migration is not run by the app.

-- One row stores whether matching alerts are paused. Preference selections are
-- normalized below so matching can join directly against markets and request roles.
create table if not exists worker_preferences (
  user_id uuid primary key references worker_profiles(user_id) on delete cascade,
  alerts_paused boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists worker_market_preferences (
  user_id uuid not null references worker_profiles(user_id) on delete cascade,
  market_id uuid not null references markets(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, market_id)
);

create index if not exists worker_market_preferences_market_idx
  on worker_market_preferences (market_id, user_id);

create table if not exists worker_work_type_preferences (
  user_id uuid not null references worker_profiles(user_id) on delete cascade,
  work_type text not null
    check (work_type in ('Shop assistant', 'Cashier', 'Delivery helper', 'Stock handler')),
  created_at timestamptz not null default now(),
  primary key (user_id, work_type)
);

create index if not exists worker_work_type_preferences_type_idx
  on worker_work_type_preferences (work_type, user_id);

-- The app uses server-side tagged SQL; expose no direct client policies.
alter table worker_preferences enable row level security;
alter table worker_market_preferences enable row level security;
alter table worker_work_type_preferences enable row level security;
