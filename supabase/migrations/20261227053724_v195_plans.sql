alter table public.teams
  add column if not exists plan_limit int not null default 3,
  add column if not exists comp boolean not null default false,
  add column if not exists license_key text unique,
  add column if not exists license_tier text,
  add column if not exists license_status text,
  add column if not exists license_checked_at timestamptz;

-- coaches can rename their team and set its look, but plan fields only change on the server
create or replace function private.guard_team_plan() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.plan_limit := old.plan_limit; new.comp := old.comp; new.license_key := old.license_key;
    new.license_tier := old.license_tier; new.license_status := old.license_status; new.license_checked_at := old.license_checked_at;
  end if;
  return new;
end $$;
create trigger guard_team_plan before update on public.teams for each row execute function private.guard_team_plan();
create or replace function private.guard_team_insert() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.plan_limit := 3; new.comp := false; new.license_key := null; new.license_tier := null; new.license_status := null; new.license_checked_at := null;
  end if;
  return new;
end $$;
create trigger guard_team_insert before insert on public.teams for each row execute function private.guard_team_insert();

-- joining a full team is refused unless the team is free for life
create or replace function public.join_team(code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare t public.teams; n int;
begin
  if (select auth.uid()) is null then raise exception 'Not signed in'; end if;
  select * into t from public.teams where invite_code = upper(trim(code));
  if t.id is null then raise exception 'That invite code doesn''t match a team'; end if;
  if exists(select 1 from public.team_members where team_id = t.id and athlete_id = (select auth.uid())) then return t.id; end if;
  select count(*) into n from public.team_members where team_id = t.id;
  if not t.comp and n >= t.plan_limit then raise exception 'This team is full. Ask your coach to upgrade their WhiteLight plan.'; end if;
  insert into public.team_members(team_id, athlete_id) values (t.id, (select auth.uid())) on conflict do nothing;
  return t.id;
end $$;

insert into public.app_secrets values ('gumroad_product_id', 'UnaPBzOjO9lKqsvqX3eHbg=='), ('gumroad_url', 'https://onyxlab.gumroad.com/l/rymrw')
  on conflict (name) do update set value = excluded.value;

-- Repo copy: a one-off update that made one specific team free for life is left out.
