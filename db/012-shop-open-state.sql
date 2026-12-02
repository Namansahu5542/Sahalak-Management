-- 012-shop-open-state.sql: owner-controlled current trading state; independent of review status.
-- Additive and safe to rerun. Apply after 011-help-requests.sql.
alter table shops add column if not exists is_open boolean not null default true;
