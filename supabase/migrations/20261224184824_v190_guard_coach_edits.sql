create or replace function private.guard_set_update() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_coach_of(old.athlete_id) then
    new.reviewed_at := old.reviewed_at; new.verdict := old.verdict; new.is_pr := old.is_pr; new.pr_prev := old.pr_prev;
    new.starred := old.starred; new.video_deleted := old.video_deleted;
  end if;
  if old.athlete_id is distinct from (select auth.uid()) and (select auth.uid()) is not null then
    -- coaches may star, call and clean up clips, but never change what the lifter logged
    new.athlete_id := old.athlete_id; new.lift := old.lift; new.weight_kg := old.weight_kg; new.reps := old.reps;
    new.rpe := old.rpe; new.notes := old.notes; new.performed_on := old.performed_on; new.plan_ref := old.plan_ref;
    if new.video_path is not null then new.video_path := old.video_path; end if;
  end if;
  return new;
end $$;
