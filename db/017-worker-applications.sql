-- Worker applications and owner decisions for staffing requests.
-- Requires 007-shops-review.sql (audit_log), 011-help-requests.sql,
-- and 016-worker-notifications.sql.
-- Apply manually after migration 016.

create table if not exists worker_request_applications (
  id uuid primary key default gen_random_uuid(),
  help_request_id uuid not null references help_requests(id) on delete cascade,
  worker_id uuid not null references worker_profiles(user_id) on delete cascade,
  status text not null default 'applied' check (status in ('applied', 'withdrawn', 'accepted', 'declined')),
  applied_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  decided_by uuid references users(id) on delete set null,
  decided_at timestamptz,
  unique (help_request_id, worker_id)
);

create index if not exists worker_request_applications_worker_idx
  on worker_request_applications (worker_id, updated_at desc);
create index if not exists worker_request_applications_request_status_idx
  on worker_request_applications (help_request_id, status, applied_at);

alter table worker_request_applications enable row level security;
