-- 009-shop-edit-audit.sql: record every owner edit of a shop in audit_log, automatically.
-- A trigger sees every UPDATE of a shop, so edits made by the current form, a future edit page, or a script are all
-- covered without changing application code. Requires 007-shop-review.sql (audit_log) and 008-shop-location.sql (PostGIS).
-- Safe to re-run. v2: array_append instead of || (untyped literal ambiguity), and the audit insert cannot block a save.
--
-- What is recorded: which of these changed: name, phone, address, road, market, location (moved more than 1 m),
-- shop photo, owner photo. Category changes live in another table and already send the shop back to review.
-- Admin review updates (status, reviewed_by, reviewed_at, rejection_reason) are NOT logged here.
-- Limit: the database cannot tell WHO made an UPDATE, so the owner is recorded as the actor. An edit you make by hand
-- in the SQL editor would also appear as an owner edit.

create or replace function log_shop_edit() returns trigger
language plpgsql
as $$
declare
  changed text[] := '{}';
begin
  if new.shop_name       is distinct from old.shop_name       then changed := array_append(changed, 'name'); end if;
  if new.phone           is distinct from old.phone           then changed := array_append(changed, 'phone'); end if;
  if new.address         is distinct from old.address         then changed := array_append(changed, 'address'); end if;
  if new.road_name       is distinct from old.road_name       then changed := array_append(changed, 'road'); end if;
  if new.market_id       is distinct from old.market_id       then changed := array_append(changed, 'market'); end if;
  if new.image_path      is distinct from old.image_path      then changed := array_append(changed, 'shop photo'); end if;
  if new.owner_photo_path is distinct from old.owner_photo_path then changed := array_append(changed, 'owner photo'); end if;
  if new.location is distinct from old.location
     and (old.location is null or new.location is null or st_distance(old.location, new.location) > 1) then
    changed := array_append(changed, 'location');
  end if;

  if cardinality(changed) > 0 then
    begin
      insert into audit_log (actor_id, action, entity, entity_id, details)
      values (
        new.owner_id, 'shop.edited', 'shop', new.id,
        jsonb_build_object(
          'changed', to_jsonb(changed),
          'name_from', case when 'name' = any(changed) then old.shop_name end,
          'name_to',   case when 'name' = any(changed) then new.shop_name end,
          'status_after', new.status,
          'via', 'db-trigger'
        )
      );
    exception when others then
      -- An audit problem must never block an owner's save. The reason shows up in the Postgres logs.
      raise warning 'shop edit audit failed for shop %: % (%)', new.id, sqlerrm, sqlstate;
    end;
  end if;
  return null;
end;
$$;

drop trigger if exists shops_log_edit on shops;
create trigger shops_log_edit
  after update on shops
  for each row
  execute function log_shop_edit();