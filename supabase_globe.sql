-- =============================================================================
-- Gaggle World: real-world coordinates for places (for the globe)
-- Run AFTER supabase_multi_flock.sql. Safe to run more than once.
--
-- What it does:
--   1. Adds lat / lng columns to places
--   2. Converts every old pin (rel_x / rel_y = position on the UT campus
--      picture) into latitude / longitude, so nothing disappears
--   3. rel_x / rel_y are no longer filled in for new places
--
-- The conversion was fitted to landmarks on the old campus image (UT Tower,
-- DKR Stadium, LBJ Library, PCL); converted pins land within ~25 m.
-- =============================================================================

alter table public.places add column if not exists lat double precision;
alter table public.places add column if not exists lng double precision;

alter table public.places alter column rel_x drop not null;
alter table public.places alter column rel_y drop not null;

update public.places
set lat = 30.29253203 + 0.00014077 * rel_x - 0.01138048 * rel_y,
    lng = -97.74858217 + 0.01802257 * rel_x + 0.00198483 * rel_y
where lat is null
  and rel_x is not null
  and rel_y is not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'places_lat_range') then
    alter table public.places add constraint places_lat_range check (lat between -90 and 90);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'places_lng_range') then
    alter table public.places add constraint places_lng_range check (lng between -180 and 180);
  end if;
end $$;

notify pgrst, 'reload schema';
