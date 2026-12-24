-- =============================================================================
-- Gaggle: a home pin for every goose (where their goose stands on the globe)
-- Run once in Supabase → SQL Editor. Safe to run more than once.
-- =============================================================================

alter table public.users add column if not exists home_lat double precision;
alter table public.users add column if not exists home_lng double precision;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'users_home_lat_range') then
    alter table public.users add constraint users_home_lat_range check (home_lat between -90 and 90);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'users_home_lng_range') then
    alter table public.users add constraint users_home_lng_range check (home_lng between -180 and 180);
  end if;
end $$;

-- Set (or clear, with nulls) your own home. Only touches your own row.
create or replace function public.set_my_home(p_lat double precision, p_lng double precision)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if (p_lat is null) <> (p_lng is null) then
    raise exception 'Give both a latitude and a longitude.';
  end if;
  update public.users
  set home_lat = p_lat, home_lng = p_lng
  where auth_id = auth.uid();
  if not found then
    raise exception 'You need a Gaggle profile first.';
  end if;
end
$$;

revoke execute on function public.set_my_home(double precision, double precision) from public, anon;
grant  execute on function public.set_my_home(double precision, double precision) to authenticated;

notify pgrst, 'reload schema';
