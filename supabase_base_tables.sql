-- =============================================================================
-- Gaggle World: base tables for a BRAND-NEW, empty Supabase project
-- (Skip this file on a project that already has Gaggle's tables.)
--
-- Run these in Supabase → SQL Editor, in this order:
--   1. supabase_base_tables.sql        (this file)
--   2. supabase_security_migration.sql
--   3. supabase_photos_migration.sql
--   4. supabase_flock_invites.sql
--   5. supabase_multi_flock.sql
--   6. supabase_globe.sql
-- Then: Authentication → Sign In / Providers → Email → turn OFF "Confirm email".
-- =============================================================================

create table if not exists public.flocks (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  emoji       text,
  description text,
  created_at  timestamptz not null default now()
);

create table if not exists public.users (
  id            uuid primary key default gen_random_uuid(),
  username      text not null,
  password_hash text,
  avatar_id     text,
  role          text,
  flock_id      uuid references public.flocks(id),
  created_at    timestamptz not null default now()
);

create unique index if not exists users_username_lower_key on public.users (lower(username));

create table if not exists public.places (
  id                  bigint generated always as identity primary key,
  name                text,
  review              text,
  rating              int,
  rel_x               double precision,
  rel_y               double precision,
  photo_count         int default 0,
  place_type          text default 'cafe',
  created_by_goose_id uuid references public.users(id) on delete set null,
  flock_id            uuid references public.flocks(id),
  created_at          timestamptz not null default now()
);

create table if not exists public.place_people (
  id       bigint generated always as identity primary key,
  place_id bigint not null references public.places(id) on delete cascade,
  goose_id uuid   not null references public.users(id)  on delete cascade
);

-- Legacy table from the first version; kept only so the security migration runs.
create table if not exists public.geese (
  id   bigint generated always as identity primary key,
  name text
);

create table if not exists public.flock_members (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references public.users(id)  on delete cascade,
  flock_id  uuid not null references public.flocks(id) on delete cascade,
  avatar_id text,
  role      text,
  joined_at timestamptz not null default now()
);

-- Points: 10 for a place you added, 5 for one you were tagged at.
create or replace view public.flock_leaderboard as
select u.id as user_id,
       u.username,
       fm.avatar_id,
       fm.role,
       fm.flock_id,
       count(distinct pp.place_id) as places_visited,
       coalesce(sum(
         case
           when pp.place_id is null then null::integer
           when p.created_by_goose_id = u.id then 10
           else 5
         end), 0::bigint)::integer as total_points
from public.flock_members fm
join public.users u            on u.id = fm.user_id
left join public.places p      on p.flock_id = fm.flock_id
left join public.place_people pp on pp.place_id = p.id and pp.goose_id = u.id
group by u.id, u.username, fm.avatar_id, fm.role, fm.flock_id;
