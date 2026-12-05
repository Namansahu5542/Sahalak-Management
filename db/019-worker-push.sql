-- 019-worker-push.sql
-- Per-device Web Push subscriptions for approved worker accounts.
-- Requires db/014-worker-profiles.sql; apply manually after db/018-worker-email-digests.sql.
-- The application uses server-side SQL; direct browser access is denied by RLS.

create table if not exists worker_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references worker_profiles(user_id) on delete cascade,
  endpoint text not null unique
    check (endpoint like 'https://%'),
  p256dh text not null
    check (length(p256dh) between 1 and 256),
  auth text not null
    check (length(auth) between 1 and 256),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_success_at timestamptz
);

create index if not exists worker_push_subscriptions_worker_created_idx
  on worker_push_subscriptions (worker_id, created_at desc);

alter table worker_push_subscriptions enable row level security;

comment on table worker_push_subscriptions is
  'Private per-device Web Push subscriptions. Store and access only through the server application.';
comment on column worker_push_subscriptions.endpoint is
  'Sensitive push-service capability URL; never expose in client responses or logs.';
