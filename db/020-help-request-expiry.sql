-- 020-help-request-expiry.sql
-- Persist the time-expired lifecycle state for help requests.
-- Apply manually after db/019-worker-push.sql to the intended database.

alter table help_requests
  drop constraint if exists help_requests_status_check;

alter table help_requests
  add constraint help_requests_status_check
  check (status in ('open', 'closed', 'filled', 'expired'));

-- Supports batches that find open requests by their scheduled end time.
create index if not exists help_requests_open_end_idx
  on help_requests (shift_date, end_time, id)
  where status = 'open';

comment on column help_requests.status is
  'Request lifecycle: open until the scheduled end time, closed by the owner, filled at capacity, or expired after end time.';

-- One database-backed rule is shared by every read, write, and future expiry job.
-- Interpret the submitted local date/time in India time, independent of DB session TZ.
create or replace function help_request_has_ended(p_shift_date date, p_end_time time)
returns boolean
language sql
stable
as $$
  select ((p_shift_date + p_end_time) at time zone 'Asia/Kolkata') <= now();
$$;
