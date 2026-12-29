-- Finding 1 and 6: coaches can't repoint a membership at another user, team, or another team's program
create or replace function private.guard_team_member() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  new.team_id := old.team_id; new.athlete_id := old.athlete_id;
  if new.program_id is not null and new.program_id is distinct from old.program_id
     and not exists (select 1 from public.programs p where p.id = new.program_id and p.team_id = new.team_id) then
    raise exception 'That program belongs to another team';
  end if;
  return new;
end $$;
create or replace trigger team_members_guard before update on public.team_members
  for each row execute function private.guard_team_member();

alter policy "programs assigned read" on public.programs
  using (exists (select 1 from public.team_members m
                 where m.program_id = programs.id and m.athlete_id = (select auth.uid()) and m.team_id = programs.team_id));

-- Finding 7: the head coach can only approve; who and which team stay fixed
create or replace function private.guard_team_coach() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then new.team_id := old.team_id; new.coach_id := old.coach_id; end if;
  return new;
end $$;
create or replace trigger team_coaches_guard before update on public.team_coaches
  for each row execute function private.guard_team_coach();

-- pending coaches don't count as teammates (profile visibility)
create or replace function private.in_team(tid uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.teams where id = tid and coach_id = who)
      or exists(select 1 from public.team_coaches where team_id = tid and coach_id = who and approved)
      or exists(select 1 from public.team_members where team_id = tid and athlete_id = who);
$$;

-- Finding 8: nobody can move a set to another lifter
create or replace function private.guard_set_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then return new; end if; -- server jobs (clip cleanup)
  new.athlete_id := old.athlete_id;
  if not private.is_coach_of(old.athlete_id) then
    new.reviewed_at := old.reviewed_at; new.verdict := old.verdict; new.is_pr := old.is_pr; new.pr_prev := old.pr_prev;
    new.starred := old.starred; new.video_deleted := old.video_deleted;
  end if;
  if old.athlete_id is distinct from (select auth.uid()) then
    new.lift := old.lift; new.weight_kg := old.weight_kg; new.reps := old.reps;
    new.rpe := old.rpe; new.notes := old.notes; new.performed_on := old.performed_on; new.plan_ref := old.plan_ref;
    if new.video_path is not null then new.video_path := old.video_path; end if;
  end if;
  return new;
end $$;

-- Finding 2 and 5: one team per lifter, one team per coach, and the plan limit is checked under a row lock
create or replace function public.team_by_code(code text) returns text
language plpgsql security definer set search_path = '' as $$
declare nm text; uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if (select count(*) from private.join_attempts where user_id = uid and not ok and at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Wait an hour and try again.'; end if;
  select name into nm from public.teams where invite_code = upper(trim(code)) or coach_code = upper(trim(code));
  if nm is null then insert into private.join_attempts(user_id, ok) values (uid, false); end if;
  return nm;
end $$;
revoke execute on function public.team_by_code(text) from public, anon;
grant execute on function public.team_by_code(text) to authenticated;

create or replace function public.join_team(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t public.teams; n int; uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if (select count(*) from private.join_attempts where user_id = uid and not ok and at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Wait an hour and try again.'; end if;
  select * into t from public.teams where invite_code = upper(trim(code)) for update;
  if t.id is null then insert into private.join_attempts(user_id, ok) values (uid, false); return null; end if;
  if exists(select 1 from public.team_members where team_id = t.id and athlete_id = uid) then return t.id; end if;
  if exists(select 1 from public.team_members where athlete_id = uid) then
    raise exception 'You''re already on a team. Ask your current coach to remove you first.'; end if;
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
  if exists(select 1 from public.team_coaches where team_id = tid and coach_id = uid) then return tid; end if;
  if exists(select 1 from public.teams where coach_id = uid) or exists(select 1 from public.team_coaches where coach_id = uid) then
    raise exception 'You already coach a team. Leave it first to join another.'; end if;
  insert into public.team_coaches(team_id, coach_id, approved) values (tid, uid, false) on conflict do nothing;
  insert into private.join_attempts(user_id, ok) values (uid, true);
  return tid;
end $$;

-- Finding 9: a licence key can only be on one team, in either slot
create unique index if not exists teams_extra_license_key_key on public.teams (extra_license_key);
create or replace function private.guard_license_unique() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.license_key is not null and exists (select 1 from public.teams where id <> new.id and (license_key = new.license_key or extra_license_key = new.license_key)) then
    raise exception 'licence key already used by another team'; end if;
  if new.extra_license_key is not null and exists (select 1 from public.teams where id <> new.id and (license_key = new.extra_license_key or extra_license_key = new.extra_license_key)) then
    raise exception 'licence key already used by another team'; end if;
  return new;
end $$;
create or replace trigger teams_license_unique before insert or update of license_key, extra_license_key on public.teams
  for each row execute function private.guard_license_unique();

-- Finding 4: each item is notified once
create table if not exists public.notify_log (kind text not null, item_id uuid not null, sent_at timestamptz not null default now(), primary key (kind, item_id));
alter table public.notify_log enable row level security;
revoke all on public.notify_log from anon, authenticated;

-- Finding 3: optional shared secret for the Gumroad ping URL (empty until the URL in Gumroad is updated)
insert into public.app_secrets(name, value) values ('gumroad_ping_token', '') on conflict (name) do nothing;
