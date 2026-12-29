-- v1.9.9: coach accounts must pass two-factor (an authenticator-app / TOTP code).
--
-- Enforcement lives in the database, not just the app: a coach's elevated access
-- requires a session at assurance level aal2 (password + a verified TOTP factor).
-- Because every coach privilege flows through private.coaches_team() -- directly
-- for team_coaches/programs/announcements/member_notes/brand storage, and through
-- private.is_coach_of()/is_team_coach() for lifters' sets, comments, bodyweights,
-- meet plans and clips -- adding the aal2 check here alone gates all of it.
--
-- A coach with no verified factor is held out of team data until they enroll;
-- enrolment uses the Auth API (auth.mfa.enroll), which does not go through these
-- helpers, so a coach can always set the factor up. Athletes never match these
-- paths, so they are completely unaffected. Service-role jobs (notify, cleanup)
-- bypass RLS and so are unaffected too.
--
-- IMPORTANT: apply this only after the v1.9.9 frontend (which makes a coach enrol
-- on sign-in) is deployed, otherwise a coach on the old app has no way to reach
-- aal2 and would lose access to their team until the new app ships.

create or replace function private.coaches_team(tid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select auth.jwt()->>'aal') = 'aal2'
     and (exists (select 1 from public.teams t
                   where t.id = tid and t.coach_id = (select auth.uid()))
       or exists (select 1 from public.team_coaches c
                   where c.team_id = tid and c.coach_id = (select auth.uid()) and c.approved));
$$;

-- Reads that don't go through coaches_team() reach the team through private.my_teams()
-- instead: profile reads (via shares_team), the team_board leaderboard, announcements,
-- and the teams table. Those would still expose teammates' names, best lifts, bodyweight
-- and the team's invite/coach codes to a coach who has only a password. Gate the two
-- *coach* branches of my_teams() on aal2 so the same two-factor rule covers them, while
-- leaving the team_members branch open -- athletes are never aal2 and must keep seeing
-- their coach, teammates and leaderboard.
create or replace function private.my_teams() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.teams
    where coach_id = (select auth.uid()) and (select auth.jwt()->>'aal') = 'aal2'
  union select team_id from public.team_coaches
    where coach_id = (select auth.uid()) and approved and (select auth.jwt()->>'aal') = 'aal2'
  union select team_id from public.team_members
    where athlete_id = (select auth.uid());
$$;

-- The live "teams read" policy (v193) also had a raw `coach_id = auth.uid()` branch that
-- bypassed my_teams() and leaked the team row (including coach_code) to an aal1 coach.
-- Rely on the now-gated my_teams() alone; a coach's own team is in it once they reach aal2,
-- and a member still sees their team through the team_members branch.
drop policy if exists "teams read" on public.teams;
create policy "teams read" on public.teams for select to authenticated
  using (id in (select private.my_teams()));
