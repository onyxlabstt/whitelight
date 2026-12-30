-- v1.99.3: several videos per logged entry, each with an optional caption.
-- sets.clips holds every video in order: [{ "path": "...", "caption": "..." }]. video_path stays
-- as the first one, so older rows (clips = []) and older app versions keep working.
alter table public.sets add column if not exists clips jsonb not null default '[]'::jsonb;

-- Which video of the entry a timed comment, voice note or drawing belongs to (0 = first).
alter table public.comments add column if not exists clip_i smallint
  check (clip_i between 0 and 4);

-- Clean and check the list. The clean-up job deletes these paths with full access, so every
-- path must be inside the lifter's own folder.
create or replace function private.check_set_clips() returns trigger
language plpgsql security definer set search_path = '' as $$
declare el jsonb; out jsonb := '[]'::jsonb; p text; c text; seen text[] := '{}';
begin
  -- clearing the video clears the whole list
  if tg_op = 'UPDATE' and new.video_path is null and old.video_path is not null then
    new.clips := '[]'::jsonb; return new;
  end if;
  if new.clips is null then new.clips := '[]'::jsonb; end if;
  if jsonb_typeof(new.clips) <> 'array' then raise exception 'Bad video list'; end if;
  if jsonb_array_length(new.clips) > 5 then raise exception 'Up to 5 videos per entry'; end if;
  for el in select value from jsonb_array_elements(new.clips) loop
    if jsonb_typeof(el) <> 'object' or jsonb_typeof(el->'path') is distinct from 'string'
       or coalesce(jsonb_typeof(el->'caption'), 'null') not in ('string', 'null') then raise exception 'Bad video list'; end if;
    p := el->>'path'; c := nullif(btrim(el->>'caption'), '');
    if p !~ ('^' || new.athlete_id::text || '/[A-Za-z0-9-]+\.[a-z0-9]{1,8}$') or p = any (seen) then raise exception 'Bad video path'; end if;
    if char_length(c) > 100 then raise exception 'Captions can be up to 100 characters'; end if;
    seen := seen || p;
    out := out || jsonb_build_array(jsonb_build_object('path', p, 'caption', c));
  end loop;
  new.clips := out;
  if jsonb_array_length(out) > 0 then new.video_path := out->0->>'path'; end if;
  return new;
end $$;
-- Triggers run in name order: sets_validate_clips comes after sets_guard.
drop trigger if exists sets_validate_clips on public.sets;
create trigger sets_validate_clips before insert or update on public.sets
  for each row execute function private.check_set_clips();

-- Only the lifter may change their videos and captions. A coach can't clear them either.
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
    new.clips := old.clips;
    new.video_path := old.video_path; -- also when a coach sends null, or the whole list would be cleared
  end if;
  return new;
end $$;
