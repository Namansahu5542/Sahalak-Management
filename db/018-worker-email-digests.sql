-- Durable, deduplicated email digest outbox for worker request matches.
-- Requires db/016-worker-notifications.sql and db/017-worker-applications.sql.
-- Apply manually to the intended database; the app never runs migrations.

create table if not exists worker_email_digests (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references worker_profiles(user_id) on delete cascade,
  window_start timestamptz not null,
  send_after timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'sent', 'failed', 'rate_limited', 'suppressed')),
  attempt_count smallint not null default 0 check (attempt_count between 0 and 6),
  next_attempt_at timestamptz not null default now(),
  processing_started_at timestamptz,
  sent_at timestamptz,
  provider_id text,
  payload jsonb,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (worker_id, window_start),
  check ((status = 'sent') = (sent_at is not null))
);

create table if not exists worker_email_digest_items (
  digest_id uuid not null references worker_email_digests(id) on delete cascade,
  worker_id uuid not null,
  help_request_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (digest_id, help_request_id),
  foreign key (worker_id, help_request_id)
    references worker_notifications(worker_id, help_request_id) on delete cascade
);

create index if not exists worker_email_digests_due_idx
  on worker_email_digests (send_after, next_attempt_at, created_at)
  where status in ('pending', 'failed');

create index if not exists worker_email_digests_worker_sent_idx
  on worker_email_digests (worker_id, sent_at desc)
  where status = 'sent';

alter table worker_email_digests enable row level security;
alter table worker_email_digest_items enable row level security;
