-- Fix 1: role can't be changed by users after sign-up
create or replace function private.guard_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then new.id := old.id; new.role := old.role; end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles for each row execute function private.guard_profile();

-- Fix 3: assistant coaches need the head coach's approval
alter table public.team_coaches add column if not exists approved boolean not null default false;
update public.team_coaches set approved = true;

create or replace function private.coaches_team(tid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.teams where id = tid and coach_id = (select auth.uid()))
      or exists (select 1 from public.team_coaches where team_id = tid and coach_id = (select auth.uid()) and approved);
$$;
create or replace function private.my_teams() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.teams where coach_id = (select auth.uid())
  union select team_id from public.team_coaches where coach_id = (select auth.uid()) and approved
  union select team_id from public.team_members where athlete_id = (select auth.uid());
$$;
drop policy if exists "team coaches read" on public.team_coaches;
create policy "team coaches read" on public.team_coaches for select to authenticated
  using (private.coaches_team(team_id) or coach_id = (select auth.uid())
         or exists (select 1 from public.teams t where t.id = team_id and t.coach_id = (select auth.uid())));
drop policy if exists "head approves coaches" on public.team_coaches;
create policy "head approves coaches" on public.team_coaches for update to authenticated
  using (exists (select 1 from public.teams t where t.id = team_id and t.coach_id = (select auth.uid())))
  with check (exists (select 1 from public.teams t where t.id = team_id and t.coach_id = (select auth.uid())));

-- Fix 4: longer codes + limited join attempts
create table if not exists private.join_attempts (user_id uuid not null, at timestamptz not null default now(), ok boolean not null);
create index if not exists join_attempts_user_at on private.join_attempts (user_id, at);
create or replace function private.new_code() returns text language sql volatile set search_path = '' as $$
  select upper(encode(extensions.gen_random_bytes(6), 'hex'));
$$;
alter table public.teams alter column invite_code set default private.new_code(),
                         alter column coach_code set default private.new_code();
update public.teams set invite_code = private.new_code(), coach_code = private.new_code();

create or replace function public.join_team(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t public.teams; n int; uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if (select count(*) from private.join_attempts where user_id = uid and not ok and at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Wait an hour and try again.'; end if;
  select * into t from public.teams where invite_code = upper(trim(code));
  if t.id is null then insert into private.join_attempts(user_id, ok) values (uid, false); return null; end if;
  if exists(select 1 from public.team_members where team_id = t.id and athlete_id = uid) then return t.id; end if;
  select count(*) into n from public.team_members where team_id = t.id;
  if not t.comp and n >= t.plan_limit then raise exception 'This team is full. Ask your coach to upgrade their WhiteLight plan.'; end if;
  insert into public.team_members(team_id, athlete_id) values (t.id, uid) on conflict do nothing;
  insert into private.join_attempts(user_id, ok) values (uid, true);
  return t.id;
end $$;

create or replace function public.join_as_coach(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare tid uuid; uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if not exists(select 1 from public.profiles where id = uid and role = 'coach') then raise exception 'Only coach accounts can join as a coach'; end if;
  if (select count(*) from private.join_attempts where user_id = uid and not ok and at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Wait an hour and try again.'; end if;
  select id into tid from public.teams where coach_code = upper(trim(code));
  if tid is null then insert into private.join_attempts(user_id, ok) values (uid, false); return null; end if;
  if exists(select 1 from public.teams where id = tid and coach_id = uid) then return tid; end if;
  insert into public.team_coaches(team_id, coach_id, approved) values (tid, uid, false) on conflict do nothing;
  insert into private.join_attempts(user_id, ok) values (uid, true);
  return tid;
end $$;

-- Fix 2: hide team secrets; head coach gets them from team_codes()
revoke select on public.teams from anon, authenticated;
grant select (id, coach_id, name, created_at, brand_color, logo_path, plan_limit, comp,
              license_tier, license_status, license_checked_at) on public.teams to authenticated;
create or replace function public.team_codes(tid uuid)
returns table (invite_code text, coach_code text, license_key text, billing_email text, extra_license_key text)
language sql stable security definer set search_path = '' as $$
  select t.invite_code,
         case when t.coach_id = (select auth.uid()) then t.coach_code end,
         case when t.coach_id = (select auth.uid()) then t.license_key end,
         case when t.coach_id = (select auth.uid()) then t.billing_email end,
         case when t.coach_id = (select auth.uid()) then t.extra_license_key end
  from public.teams t where t.id = tid and private.coaches_team(tid);
$$;
revoke execute on function public.team_codes(uuid) from public, anon;
grant execute on function public.team_codes(uuid) to authenticated;

-- Fix 5: coach-only private notes
create table if not exists public.member_notes (
  team_id uuid not null references public.teams(id) on delete cascade,
  athlete_id uuid not null references auth.users(id) on delete cascade,
  notes text, updated_at timestamptz not null default now(),
  primary key (team_id, athlete_id));
alter table public.member_notes enable row level security;
drop policy if exists "coaches only" on public.member_notes;
create policy "coaches only" on public.member_notes for all to authenticated
  using (private.coaches_team(team_id)) with check (private.coaches_team(team_id));
grant select, insert, update, delete on public.member_notes to authenticated;
insert into public.member_notes (team_id, athlete_id, notes)
  select team_id, athlete_id, coach_notes from public.team_members where coach_notes is not null
  on conflict do nothing;
alter table public.team_members drop column if exists coach_notes;

-- Fix 6: file paths must be in the owner's own folder; brand colours must be hex
alter table public.sets add constraint sets_video_own check (video_path is null or video_path like athlete_id::text || '/%');
alter table public.comments add constraint comments_media_own
  check ((audio_path is null or audio_path like author_id::text || '/%') and (image_path is null or image_path like author_id::text || '/%'));
alter table public.teams add constraint teams_brand_hex check (brand_color is null or brand_color ~ '^#[0-9a-fA-F]{6}$');

-- Fix 7: signed-out visitors get no table access at all
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
