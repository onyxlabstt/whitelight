-- v1.99.6: when a plan ends or shrinks, only as many lifters as it covers can use the team.
-- The lifters who joined first are covered. Upgrading, or removing someone, brings the next ones back by itself.

-- Joining order, not a date. "generated always" means nobody can set or change it.
alter table public.team_members add column seq bigint generated always as identity;

create function private.covered(tid uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.team_members m join public.teams t on t.id = m.team_id
    where m.team_id = tid and m.athlete_id = who
      and (t.comp or (select count(*) from public.team_members o where o.team_id = tid and o.seq < m.seq) < t.plan_limit));
$$;
revoke execute on function private.covered(uuid, uuid) from public, anon;
grant execute on function private.covered(uuid, uuid) to authenticated;

-- For the notify function: who may get or cause team notifications.
create function public.covered_lifters(p_team uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select athlete_id from public.team_members where team_id = p_team and private.covered(p_team, athlete_id) $$;
revoke execute on function public.covered_lifters(uuid) from public, anon, authenticated;
grant execute on function public.covered_lifters(uuid) to service_role;

-- Coaches: sets, videos, comments, meets, bodyweights and calls all go through this one check.
create or replace function private.is_coach_of(athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.team_members tm where tm.athlete_id = athlete
    and private.coaches_team(tm.team_id) and private.covered(tm.team_id, tm.athlete_id));
$$;

-- Lifters: team page, posts, leaderboard and coach go through this one.
create or replace function private.my_teams() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select id from public.teams
    where coach_id = (select auth.uid()) and (select auth.jwt()->>'aal') = 'aal2'
  union select team_id from public.team_coaches
    where coach_id = (select auth.uid()) and approved and (select auth.jwt()->>'aal') = 'aal2'
  union select team_id from public.team_members
    where athlete_id = (select auth.uid()) and private.covered(team_id, athlete_id);
$$;

drop policy "programs assigned read" on public.programs;
create policy "programs assigned read" on public.programs for select to authenticated
  using (exists(select 1 from public.team_members m where m.program_id = programs.id and m.team_id = programs.team_id
    and m.athlete_id = (select auth.uid()) and private.covered(m.team_id, m.athlete_id)));

-- Their old sets stay theirs to read, export and delete. Only logging new ones waits.
create function private.may_log() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists(select 1 from public.team_members m where m.athlete_id = (select auth.uid()) and not private.covered(m.team_id, m.athlete_id)) $$;
revoke execute on function private.may_log() from public, anon;
grant execute on function private.may_log() to authenticated;
create policy "log only when covered" on public.sets as restrictive for insert to authenticated with check ((select private.may_log()));

create or replace function public.team_board()
returns table(athlete_id uuid, full_name text, weight_class text, division text, total numeric, bodyweight numeric, is_me boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.weight_class, p.division, (p.best_squat + p.best_bench + p.best_deadlift),
         (select b.kg from public.bodyweights b where b.athlete_id = p.id order by b.on_date desc limit 1), p.id = (select auth.uid())
  from public.team_members m join public.profiles p on p.id = m.athlete_id
  where m.team_id in (select private.my_teams()) and private.covered(m.team_id, m.athlete_id)
    and (p.show_on_board or p.id = (select auth.uid()) or private.coaches_team(m.team_id))
    and p.best_squat is not null and p.best_bench is not null and p.best_deadlift is not null;
$$;

-- Nobody signed in can move a lifter up or down the line.
create or replace function private.guard_team_member() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  new.team_id := old.team_id; new.athlete_id := old.athlete_id; new.seq := old.seq;
  if new.program_id is not null and new.program_id is distinct from old.program_id
     and not exists (select 1 from public.programs p where p.id = new.program_id and p.team_id = new.team_id) then
    raise exception 'That program belongs to another team';
  end if;
  return new;
end $$;
