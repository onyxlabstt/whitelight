
alter table public.sets add column verdict text check (verdict in ('good','no')),
  add column is_pr boolean not null default false,
  add column pr_prev numeric;
update public.sets set verdict = 'good' where reviewed_at is not null and verdict is null;
alter table public.profiles add column unit text not null default 'kg' check (unit in ('kg','lb'));

-- athletes can't touch review fields on their own sets
create or replace function private.guard_set_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_coach_of(old.athlete_id) then
    new.reviewed_at := old.reviewed_at; new.verdict := old.verdict; new.is_pr := old.is_pr; new.pr_prev := old.pr_prev;
  end if;
  return new;
end; $$;

-- inserts can't arrive pre-reviewed
drop policy "sets insert own" on public.sets;
create policy "sets insert own" on public.sets for insert to authenticated
  with check (athlete_id = (select auth.uid()) and reviewed_at is null and verdict is null and is_pr = false and pr_prev is null);

-- review a set: verdict 'good', 'no', or null to undo. Returns true when the set became a new best.
create or replace function public.review_set(sid uuid, v text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare s public.sets; col text; cur numeric; pr boolean := false;
begin
  select * into s from public.sets where id = sid for update;
  if s.id is null or not private.is_coach_of(s.athlete_id) then raise exception 'Not allowed'; end if;
  if v is not null and v not in ('good','no') then raise exception 'Bad verdict'; end if;
  col := case lower(s.lift) when 'squat' then 'best_squat' when 'bench' then 'best_bench' when 'deadlift' then 'best_deadlift' end;

  -- undoing a PR: put the previous best back if nothing else has changed it
  if s.is_pr and (v is distinct from 'good') and col is not null then
    execute format('update public.profiles set %I = $1 where id = $2 and %I = $3', col, col)
      using s.pr_prev, s.athlete_id, s.weight_kg;
    s.is_pr := false; s.pr_prev := null;
  end if;

  -- a good single on a competition lift that beats the current best becomes the new best
  if v = 'good' and not s.is_pr and col is not null and s.reps = 1 then
    execute format('select %I from public.profiles where id = $1', col) into cur using s.athlete_id;
    if cur is null or s.weight_kg > cur then
      execute format('update public.profiles set %I = $1 where id = $2', col) using s.weight_kg, s.athlete_id;
      s.is_pr := true; s.pr_prev := cur; pr := true;
    end if;
  end if;

  update public.sets set verdict = v, reviewed_at = case when v is null then null else now() end,
         is_pr = s.is_pr, pr_prev = s.pr_prev where id = sid;
  return pr;
end; $$;
revoke execute on function public.review_set(uuid, text) from anon, public;
grant execute on function public.review_set(uuid, text) to authenticated;
drop function public.mark_reviewed(uuid, boolean);
