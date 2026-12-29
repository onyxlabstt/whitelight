alter table public.teams add column if not exists gumroad_subscription_id text, add column if not exists billing_email text;
create or replace function private.guard_team_plan() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.plan_limit := old.plan_limit; new.comp := old.comp; new.license_key := old.license_key;
    new.license_tier := old.license_tier; new.license_status := old.license_status; new.license_checked_at := old.license_checked_at;
    new.gumroad_subscription_id := old.gumroad_subscription_id; new.billing_email := old.billing_email;
  end if;
  return new;
end $$;
create or replace function private.guard_team_insert() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.plan_limit := 3; new.comp := false; new.license_key := null; new.license_tier := null; new.license_status := null; new.license_checked_at := null;
    new.gumroad_subscription_id := null; new.billing_email := null;
  end if;
  return new;
end $$;
create table if not exists public.gumroad_pings(id bigserial primary key, received_at timestamptz not null default now(), resource text, team_id uuid, result text);
alter table public.gumroad_pings enable row level security;
