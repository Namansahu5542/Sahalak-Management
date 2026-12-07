-- 023-worker-date-of-birth.sql
-- Worker date of birth for the 18+ rule. Additive and safe to re-run. Apply after 022.
-- Nullable on purpose: rows created before this migration have no date of birth, and a pending row without one
-- cannot be approved (the admin review refuses it). The age rule itself lives in the application code
-- (validation/age.js) and in reviewWorker, not in a CHECK constraint, because a rule that depends on today's date
-- cannot be restored safely from a dump.
--
-- Privacy: this is personal data. It is returned only to admins in the review queue. It is never sent to owners,
-- other workers, the worker-facing application API or any public page.

alter table worker_profiles
  add column if not exists date_of_birth date;

comment on column worker_profiles.date_of_birth is
  'Self-declared date of birth, used for the 18+ rule. Admin-only; never expose to owners or public pages.';
