-- One reusable worker profile photo, stored separately from identity documents.
-- Requires db/014-worker-profiles.sql. Apply manually to the intended database.

alter table worker_profiles
  add column if not exists profile_photo_path text,
  add column if not exists profile_photo_content_type text,
  add column if not exists profile_photo_size integer,
  add column if not exists profile_photo_updated_at timestamptz;

do $$ begin
  if not exists (
    select 1 from pg_constraint where conname = 'worker_profiles_profile_photo_content_type_check'
  ) then
    alter table worker_profiles
      add constraint worker_profiles_profile_photo_content_type_check
      check (profile_photo_content_type is null or profile_photo_content_type = 'image/webp');
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'worker_profiles_profile_photo_size_check'
  ) then
    alter table worker_profiles
      add constraint worker_profiles_profile_photo_size_check
      check (profile_photo_size is null or profile_photo_size between 1 and 2097152);
  end if;
end $$;

comment on column worker_profiles.profile_photo_path is
  'Path in the private worker-profile-photos bucket; never return this path to clients.';
comment on column worker_profiles.profile_photo_updated_at is
  'Time the current reusable worker profile photo was uploaded.';
