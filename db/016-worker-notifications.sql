-- 016-worker-notifications.sql
-- In-app inbox entries for approved workers matched to open owner requests.
-- Requires db/011-help-requests.sql, db/014-worker-profiles.sql, and db/015-worker-preferences.sql.
-- Apply manually to the intended database; this migration is not run by the app.

create table if not exists worker_notifications (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references worker_profiles(user_id) on delete cascade,
  help_request_id uuid not null references help_requests(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (worker_id, help_request_id)
);

create index if not exists worker_notifications_worker_created_idx
  on worker_notifications (worker_id, created_at desc);

create index if not exists worker_notifications_request_idx
  on worker_notifications (help_request_id, worker_id);

alter table worker_notifications enable row level security;
