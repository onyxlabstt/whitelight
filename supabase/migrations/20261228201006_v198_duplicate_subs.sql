alter table public.teams add column if not exists extra_license_key text;
create or replace function private.guard_team_insert() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if (select auth.uid()) is not null then
    new.plan_limit := 3; new.comp := false; new.license_key := null; new.license_tier := null; new.license_status := null; new.license_checked_at := null;
    new.gumroad_subscription_id := null; new.billing_email := null; new.extra_license_key := null;
  end if;
  return new;
end $f$;
create or replace function private.guard_team_plan() returns trigger language plpgsql security definer set search_path to '' as $f$
begin
  if (select auth.uid()) is not null then
    new.plan_limit := old.plan_limit; new.comp := old.comp; new.license_key := old.license_key;
    new.license_tier := old.license_tier; new.license_status := old.license_status; new.license_checked_at := old.license_checked_at;
    new.gumroad_subscription_id := old.gumroad_subscription_id; new.billing_email := old.billing_email; new.extra_license_key := old.extra_license_key;
  end if;
  return new;
end $f$;
