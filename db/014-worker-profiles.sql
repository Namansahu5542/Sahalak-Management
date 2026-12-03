-- 014-worker-profiles.sql
-- Worker activation applications. Additive and safe to re-run.
-- users.role is NOT changed: a worker is a normal `user` with a row here.
--
-- Deployment requirements:
--   * Base schema (users table) must exist.
--   * Run manually against the intended database; nothing runs automatically.
--   * Provision the private `worker-documents` bucket separately
--     (add it to script/ensure-shop-image-bucket.mjs).
--   * audit_log (007) is used by the later review step, not by this file.

create table if not exists worker_profiles (
  user_id uuid primary key references users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'suspended')),
  full_name text not null,
  phone text not null,
  document_path text,
  document_content_type text,
  document_size integer,
  rejection_reason text,
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references users(id) on delete set null,
  reviewed_at timestamptz,
  document_delete_after timestamptz
);

-- Admin queue (/admin/workers tabs) and retention cleanup job.
create index if not exists worker_profiles_status_submitted_idx
  on worker_profiles (status, submitted_at);

create index if not exists worker_profiles_document_delete_after_idx
  on worker_profiles (document_delete_after)
  where document_path is not null and document_delete_after is not null;

-- Same posture as audit_log: RLS on, no policies; the app uses server-side SQL.
alter table worker_profiles enable row level security;