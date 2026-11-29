-- 008-shop-location.sql: owner-reported shop location, optional road name, a private owner photo,
-- and a service area (centre + radius) per market. Additive and safe to re-run.
-- Requires 006-market.sql, 007-shop-review.sql and the PostGIS extension (enabled in schema.sql).

do $$
begin
  if to_regprocedure('st_makepoint(double precision,double precision)') is null then
    raise exception 'PostGIS functions were not found on this connection. Enable PostGIS (create extension postgis) in a schema on the search_path.';
  end if;
end $$;

-- ------------------------------------------------------------------ shops
alter table shops add column if not exists location             geography(Point, 4326);
alter table shops add column if not exists location_source      text;          -- 'owner_gps' | 'owner_pasted' | 'admin'
alter table shops add column if not exists location_accuracy_m  real;          -- only when the phone reported it
alter table shops add column if not exists location_recorded_at timestamptz;
alter table shops add column if not exists road_name            text;          -- optional, as the owner writes it
alter table shops add column if not exists owner_photo_path     text;          -- PRIVATE bucket 'shop-private' (admin only)
alter table shops add column if not exists owner_photo_content_type text;
alter table shops add column if not exists owner_photo_size     integer;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'shops_location_source_check') then
    alter table shops add constraint shops_location_source_check
      check (location_source is null or location_source in ('owner_gps', 'owner_pasted', 'admin'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'shops_location_accuracy_check') then
    alter table shops add constraint shops_location_accuracy_check
      check (location_accuracy_m is null or location_accuracy_m >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'shops_road_name_check') then
    alter table shops add constraint shops_road_name_check
      check (road_name is null or length(road_name) <= 120);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'shops_owner_photo_size_check') then
    alter table shops add constraint shops_owner_photo_size_check
      check (owner_photo_size is null or owner_photo_size <= 2097152);
  end if;
end $$;

-- Spatial index: "shops near this point" and "another shop within 10 m" stay fast.
create index if not exists shops_location_gix on shops using gist (location);

-- ---------------------------------------------------------------- markets
-- Centre and radius of the market area. While centre is NULL the "inside the market" check is skipped.
alter table markets add column if not exists center   geography(Point, 4326);
alter table markets add column if not exists radius_m integer not null default 1500;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'markets_radius_check') then
    alter table markets add constraint markets_radius_check check (radius_m between 100 and 20000);
  end if;
end $$;

-- Set a market's area with:  node --env-file=.env.local script/set-market-area.mjs para-market <lat> <lng> [radius_m]