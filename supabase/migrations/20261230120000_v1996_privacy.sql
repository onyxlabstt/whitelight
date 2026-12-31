-- v1.99.6 privacy update. Deploy the gumroad-ping function first: it stops writing billing_email, which goes away here.

-- 1. Lifters could read a teammate's whole profile (bests, weight class) through the API, even with the leaderboard switched off.
--    Now: you see your own profile, coaches see their lifters and fellow coaches, lifters see their coaches. The leaderboard has its own function.
create or replace function private.shares_team(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(
    select 1 from private.my_teams() t
    where private.in_team(t, other)
      and (private.coaches_team(t)
        or exists(select 1 from public.teams x where x.id = t and x.coach_id = other)
        or exists(select 1 from public.team_coaches c where c.team_id = t and c.coach_id = other and c.approved)));
$$;

-- 2. Deleting an account also clears the three logs that are not linked to it.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Not signed in'; end if;
  delete from public.notify_log where item_id in (
    select id from public.sets where athlete_id = uid
    union all select c.id from public.comments c where c.author_id = uid or c.set_id in (select id from public.sets where athlete_id = uid)
    union all select a.id from public.announcements a where a.author_id = uid or a.team_id in (select id from public.teams where coach_id = uid));
  delete from public.gumroad_pings where team_id in (select id from public.teams where coach_id = uid);
  delete from private.join_attempts where user_id = uid;
  delete from auth.users where id = uid;
end $$;
revoke execute on function public.delete_my_account() from anon, public;
grant execute on function public.delete_my_account() to authenticated;

-- 3. The head coach's app needs the subscription id to open the right "cancel" page. billing_email was never shown anywhere.
drop function if exists public.team_codes(uuid);
create function public.team_codes(tid uuid)
returns table (invite_code text, coach_code text, license_key text, extra_license_key text, gumroad_subscription_id text)
language sql stable security definer set search_path = '' as $$
  select t.invite_code,
         case when t.coach_id = (select auth.uid()) then t.coach_code end,
         case when t.coach_id = (select auth.uid()) then t.license_key end,
         case when t.coach_id = (select auth.uid()) then t.extra_license_key end,
         case when t.coach_id = (select auth.uid()) then t.gumroad_subscription_id end
  from public.teams t where t.id = tid and private.coaches_team(tid);
$$;
revoke execute on function public.team_codes(uuid) from public, anon;
grant execute on function public.team_codes(uuid) to authenticated;

-- 4. Fields that were stored and never used.
create or replace function private.guard_team_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.plan_limit := 3; new.comp := false; new.license_key := null; new.license_tier := null; new.license_status := null; new.license_checked_at := null;
    new.gumroad_subscription_id := null; new.extra_license_key := null;
  end if;
  return new;
end $$;
create or replace function private.guard_team_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.plan_limit := old.plan_limit; new.comp := old.comp; new.license_key := old.license_key;
    new.license_tier := old.license_tier; new.license_status := old.license_status; new.license_checked_at := old.license_checked_at;
    new.gumroad_subscription_id := old.gumroad_subscription_id; new.extra_license_key := old.extra_license_key;
  end if;
  return new;
end $$;
create or replace function private.guard_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if not private.is_coach_of(new.athlete_id) then
    if new.data->'plan' is distinct from old.data->'plan' then new.approved := false;
    else new.approved := old.approved; end if;
  end if;
  return new;
end $$;
alter table public.teams drop column if exists billing_email;
alter table public.meet_plans drop column if exists approved_at;
alter table public.team_members drop column if exists joined_at;
alter table public.team_coaches drop column if exists added_at;

-- 5. Nobody signed in needs the payment log. Its row rules already hid it; this removes the permission too.
revoke all on public.gumroad_pings from anon, authenticated;
