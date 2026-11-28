-- 007-shop-review.sql: admin review of shops + an audit trail.
-- Additive and safe to re-run. Requires 006-market.sql.

alter table shops add column if not exists reviewed_by      uuid references users(id) on delete set null;
alter table shops add column if not exists reviewed_at      timestamptz;
alter table shops add column if not exists rejection_reason text;

-- Who did what, and when. Rows are only ever added, never edited by the app.
create table if not exists audit_log (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid references users(id) on delete set null,
  action     text not null,          -- e.g. 'shop.verified', 'shop.rejected', 'market.status'
  entity     text not null,          -- 'shop' | 'market'
  entity_id  uuid not null,
  details    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_log_entity_idx  on audit_log (entity, entity_id, created_at desc);
create index if not exists audit_log_created_idx on audit_log (created_at desc);

-- Only the server (DATABASE_URL) touches it; keep it off Supabase's public API.
alter table audit_log enable row level security;