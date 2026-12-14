-- =============================================================================
-- Gaggle: belong to several flocks, pick which one to open
-- Run AFTER supabase_flock_invites.sql.
--
-- How it works:
--   • flock_members  = every flock a person belongs to
--   • users.flock_id = the flock they currently have open ("active flock")
--   Because every existing policy checks public.my_flock_id() (the active
--   flock), places / photos / storage rules keep working unchanged.
--
-- What it does:
--   1. Tidies your existing flock_members table and fills it from everyone's
--      current flock (flock_leaderboard already reads from it, so it keeps working)
--   2. Auto-adds a membership whenever someone's active flock changes
--   3. Updates who-can-see-what for flocks, users and place tagging
--   4. Stops people changing their own flock_id directly (must use the
--      functions below, which check membership / invite codes)
--   5. Adds functions: my_flocks, switch_flock, create_flock, join_flock
-- =============================================================================

-- ── 1. Membership table ─────────────────────────────────────────────────────
-- flock_members already exists (id, user_id, flock_id, avatar_id, role,
-- joined_at) and flock_leaderboard is built on it. Make it safe to rely on.

-- One row per person per flock: remove duplicates, then enforce it.
delete from public.flock_members a
using public.flock_members b
where a.flock_id = b.flock_id
  and a.user_id  = b.user_id
  and a.ctid > b.ctid;

create unique index if not exists flock_members_flock_user_key
  on public.flock_members(flock_id, user_id);
create index if not exists flock_members_user_id_idx
  on public.flock_members(user_id);

alter table public.flock_members alter column joined_at set default now();

do $$
begin
  if (select column_default from information_schema.columns
      where table_schema = 'public' and table_name = 'flock_members'
        and column_name = 'id') is null then
    alter table public.flock_members alter column id set default gen_random_uuid();
  end if;
end $$;

-- Everyone's current flock counts as a membership.
insert into public.flock_members (flock_id, user_id, avatar_id, role)
select flock_id, id, avatar_id, role from public.users where flock_id is not null
on conflict (flock_id, user_id) do nothing;


-- ── 2. Opening a flock always records the membership ────────────────────────
create or replace function public.add_active_flock_membership()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.flock_id is not null then
    insert into public.flock_members (flock_id, user_id, avatar_id, role)
    values (new.flock_id, new.id, new.avatar_id, new.role)
    on conflict (flock_id, user_id) do nothing;
  end if;
  return new;
end
$$;

revoke execute on function public.add_active_flock_membership() from public, anon, authenticated;

drop trigger if exists users_add_flock_membership on public.users;
create trigger users_add_flock_membership
  after insert or update of flock_id on public.users
  for each row execute function public.add_active_flock_membership();


-- ── 3. Helpers + who can see what ───────────────────────────────────────────
-- security definer so policies don't recurse into each other; search_path pinned.

create or replace function public.is_flock_member(p_flock_id public.flocks.id%type)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.flock_members m
    where m.flock_id = p_flock_id and m.user_id = public.my_user_id()
  )
$$;

-- Is this person a member of the flock I currently have open?
create or replace function public.in_my_active_flock(p_user_id public.users.id%type)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.flock_members m
    where m.user_id = p_user_id and m.flock_id = public.my_flock_id()
  )
$$;

revoke execute on function public.is_flock_member(public.flocks.id%type)   from public, anon;
revoke execute on function public.in_my_active_flock(public.users.id%type) from public, anon;
grant  execute on function public.is_flock_member(public.flocks.id%type)   to authenticated;
grant  execute on function public.in_my_active_flock(public.users.id%type) to authenticated;

alter table public.flock_members enable row level security;

-- Drop any older policies on flock_members (an "insert" one would let people
-- add themselves to any flock without a code).
do $$
declare r record;
begin
  for r in select policyname from pg_policies
           where schemaname = 'public' and tablename = 'flock_members'
  loop
    execute format('drop policy %I on public.flock_members', r.policyname);
  end loop;
end $$;
revoke insert, update, delete on public.flock_members from anon, authenticated;

create policy "flock_members read my flocks"
  on public.flock_members for select to authenticated
  using (public.is_flock_member(flock_id));
-- No insert/update/delete policies: memberships only change through the
-- functions in section 5.

-- flocks: you can see every flock you belong to (needed for the picker)
drop policy if exists "flocks read own" on public.flocks;
drop policy if exists "flocks read my flocks" on public.flocks;
create policy "flocks read my flocks"
  on public.flocks for select to authenticated
  using (public.is_flock_member(id));

-- users: yourself + everyone in the flock you have open
-- (even if they currently have a different flock open)
drop policy if exists "users read own flock" on public.users;
drop policy if exists "users read active flock" on public.users;
create policy "users read active flock"
  on public.users for select to authenticated
  using (auth_id = auth.uid() or public.in_my_active_flock(id));

-- place_people: can only tag members of the flock you have open
drop policy if exists "place_people insert own flock" on public.place_people;
create policy "place_people insert own flock"
  on public.place_people for insert to authenticated
  with check (
    exists (select 1 from public.places p
            where p.id = place_id and p.flock_id = public.my_flock_id())
    and public.in_my_active_flock(goose_id)
  );


-- ── 4. No editing your own flock_id directly ────────────────────────────────
-- Before this, anyone could set users.flock_id to any flock and see its data.
-- Profiles are created by create_profile_* and flocks changed by section 5.
revoke insert, update on public.users from anon, authenticated;
grant  update (avatar_id, role) on public.users to authenticated;


-- ── 5. Functions the app calls ──────────────────────────────────────────────

-- Every flock I'm in, oldest first, with which one is open.
create or replace function public.my_flocks()
returns json
language sql stable security definer
set search_path = ''
as $$
  select coalesce(json_agg(row_to_json(x) order by x.joined_at), '[]'::json)
  from (
    select
      f.id, f.name, f.emoji, f.invite_code, m.joined_at,
      (f.id = u.flock_id) as is_active,
      (select count(*) from public.flock_members m2 where m2.flock_id = f.id) as member_count
    from public.users u
    join public.flock_members m on m.user_id = u.id
    join public.flocks f        on f.id = m.flock_id
    where u.auth_id = auth.uid()
  ) x
$$;

-- Open one of my flocks.
create or replace function public.switch_flock(p_flock_id public.flocks.id%type)
returns json
language plpgsql security definer
set search_path = ''
as $$
declare v_flock public.flocks;
begin
  if not public.is_flock_member(p_flock_id) then
    raise exception 'You''re not in that flock.';
  end if;

  update public.users set flock_id = p_flock_id where auth_id = auth.uid();
  select * into v_flock from public.flocks where id = p_flock_id;
  return row_to_json(v_flock);
end
$$;

-- Make a new flock (for someone who already has a profile) and open it.
create or replace function public.create_flock(p_flock_name text, p_flock_emoji text)
returns json
language plpgsql security definer
set search_path = ''
as $$
declare v_flock public.flocks;
begin
  if public.my_user_id() is null then
    raise exception 'You need a Gaggle profile first.';
  end if;
  if coalesce(trim(p_flock_name), '') = '' or length(trim(p_flock_name)) > 40 then
    raise exception 'Flock name must be 1–40 characters.';
  end if;

  insert into public.flocks (name, emoji, description)
  values (trim(p_flock_name), coalesce(nullif(trim(p_flock_emoji), ''), '🪿'), '')
  returning * into v_flock;

  -- The trigger from section 2 adds the membership.
  update public.users set flock_id = v_flock.id where auth_id = auth.uid();
  return row_to_json(v_flock);
end
$$;

-- Join a flock by invite code and open it.
create or replace function public.join_flock(p_invite_code text)
returns json
language plpgsql security definer
set search_path = ''
as $$
declare v_flock public.flocks;
begin
  if public.my_user_id() is null then
    raise exception 'You need a Gaggle profile first.';
  end if;

  select * into v_flock
  from public.flocks
  where invite_code = upper(trim(p_invite_code));

  if not found then
    raise exception 'No flock has that invite code — double-check it.';
  end if;

  update public.users set flock_id = v_flock.id where auth_id = auth.uid();
  return row_to_json(v_flock);
end
$$;

revoke execute on function public.my_flocks()                              from public, anon;
revoke execute on function public.switch_flock(public.flocks.id%type)      from public, anon;
revoke execute on function public.create_flock(text, text)                 from public, anon;
revoke execute on function public.join_flock(text)                         from public, anon;
grant  execute on function public.my_flocks()                              to authenticated;
grant  execute on function public.switch_flock(public.flocks.id%type)      to authenticated;
grant  execute on function public.create_flock(text, text)                 to authenticated;
grant  execute on function public.join_flock(text)                         to authenticated;


-- ── 6. Tell the API about the new functions ─────────────────────────────────
notify pgrst, 'reload schema';