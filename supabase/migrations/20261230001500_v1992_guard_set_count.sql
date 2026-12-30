-- v1.99.1 added sets.set_count but the update guard didn't cover it, so a coach could call
-- the API directly and change how many sets a lifter logged. Only the lifter may change it,
-- the same as weight, reps and RPE. Otherwise identical to the previous function.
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
    new.lift := old.lift; new.weight_kg := old.weight_kg; new.reps := old.reps; new.set_count := old.set_count;
    new.rpe := old.rpe; new.notes := old.notes; new.performed_on := old.performed_on; new.plan_ref := old.plan_ref;
    if new.video_path is not null then new.video_path := old.video_path; end if;
  end if;
  return new;
end $$;
