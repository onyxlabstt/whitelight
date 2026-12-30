-- v1.9.9.1: extend the coach two-factor (aal2) requirement to coach *write* and
-- team-admin actions.
--
-- v199 gated coach reads and the data writes that run through private.coaches_team()
-- / is_coach_of() (sets review, comments, clips, notes, programs, announcements,
-- brand, roster). But a handful of team-admin writes still used a raw
-- "coach_id = auth.uid()" check with no assurance-level requirement, so a coach with
-- only a password could still create, rename or DELETE a team (delete cascades to
-- members and announcements), approve/remove assistant coaches, or request to join a
-- team as an assistant. Gate each of those on aal2 as well.
--
-- Athletes never match these paths, so they are unaffected. A coach's own self-removal
-- from team_coaches stays open (reducing your own access needs no 2FA). Service-role
-- jobs (license, gumroad-ping) bypass RLS and are unaffected.
--
-- IMPORTANT: apply only after the v1.9.9 frontend (which makes a coach enrol on
-- sign-in) is live, so coaches already hold an aal2 session before these take effect.

-- Create a team (a coach must be enrolled before standing up a team).
drop policy if exists "teams create by coach" on public.teams;
create policy "teams create by coach" on public.teams for insert to authenticated
  with check (coach_id = (select auth.uid())
    and (select auth.jwt()->>'aal') = 'aal2'
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'coach'));

-- Rename / edit team settings (name, brand, logo, ...).
drop policy if exists "teams update own" on public.teams;
create policy "teams update own" on public.teams for update to authenticated
  using (coach_id = (select auth.uid()) and (select auth.jwt()->>'aal') = 'aal2')
  with check (coach_id = (select auth.uid()) and (select auth.jwt()->>'aal') = 'aal2');

-- Delete the team (destructive: cascades to members, announcements, ...).
drop policy if exists "teams delete own" on public.teams;
create policy "teams delete own" on public.teams for delete to authenticated
  using (coach_id = (select auth.uid()) and (select auth.jwt()->>'aal') = 'aal2');

-- Remove a coach: a coach may always remove themselves (self row), but removing
-- *another* coach (the head-coach branch) needs aal2.
drop policy if exists "team coaches remove" on public.team_coaches;
create policy "team coaches remove" on public.team_coaches for delete to authenticated
  using (coach_id = (select auth.uid())
    or (exists (select 1 from public.teams t where t.id = team_id and t.coach_id = (select auth.uid()))
        and (select auth.jwt()->>'aal') = 'aal2'));

-- Approve / un-approve assistant coaches (head-coach only).
drop policy if exists "head approves coaches" on public.team_coaches;
create policy "head approves coaches" on public.team_coaches for update to authenticated
  using (exists (select 1 from public.teams t where t.id = team_id and t.coach_id = (select auth.uid()))
         and (select auth.jwt()->>'aal') = 'aal2')
  with check (exists (select 1 from public.teams t where t.id = team_id and t.coach_id = (select auth.uid()))
         and (select auth.jwt()->>'aal') = 'aal2');

-- Request to join a team as an assistant coach (SECURITY DEFINER RPC, so RLS does
-- not apply -- guard the assurance level inside it). Mirrors the live v1982 body.
create or replace function public.join_as_coach(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare tid uuid; uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if not exists(select 1 from public.profiles where id = uid and role = 'coach') then raise exception 'Only coach accounts can join as a coach'; end if;
  if (select auth.jwt()->>'aal') is distinct from 'aal2' then raise exception 'Set up two-factor sign-in first'; end if;
  if (select count(*) from private.join_attempts where user_id = uid and not ok and at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Wait an hour and try again.'; end if;
  select id into tid from public.teams where coach_code = upper(trim(code));
  if tid is null then insert into private.join_attempts(user_id, ok) values (uid, false); return null; end if;
  if exists(select 1 from public.teams where id = tid and coach_id = uid) then return tid; end if;
  if exists(select 1 from public.team_coaches where team_id = tid and coach_id = uid) then return tid; end if;
  if exists(select 1 from public.teams where coach_id = uid) or exists(select 1 from public.team_coaches where coach_id = uid) then
    raise exception 'You already coach a team. Leave it first to join another.'; end if;
  insert into public.team_coaches(team_id, coach_id, approved) values (tid, uid, false) on conflict do nothing;
  insert into private.join_attempts(user_id, ok) values (uid, true);
  return tid;
end $$;
