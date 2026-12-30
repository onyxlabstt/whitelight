-- v1.99.3: the talk about a red-lighted attempt, between a lifter and their coach.
-- Kept in its own table (not in meet_plans.data, which both people can edit), so nobody can change
-- or fake what the other person wrote. Coaches need two-factor through private.is_coach_of().
create table if not exists public.meet_notes(
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  meet_date date not null,
  lift text not null check (lift in ('Squat', 'Bench', 'Deadlift')),
  attempt smallint not null check (attempt between 0 and 2),
  body text not null check (char_length(btrim(body)) > 0 and char_length(body) <= 1000),
  created_at timestamptz not null default now());
create index if not exists meet_notes_athlete on public.meet_notes(athlete_id, created_at);
create index if not exists meet_notes_author on public.meet_notes(author_id);
alter table public.meet_notes enable row level security;
revoke all on public.meet_notes from anon, authenticated;
grant select, delete on public.meet_notes to authenticated;
-- the server sets id and created_at, so a message can't be backdated
grant insert (athlete_id, author_id, meet_date, lift, attempt, body) on public.meet_notes to authenticated;

drop policy if exists "meet notes read" on public.meet_notes;
create policy "meet notes read" on public.meet_notes for select to authenticated
  using (athlete_id = (select auth.uid()) or private.is_coach_of(athlete_id));
drop policy if exists "meet notes write" on public.meet_notes;
create policy "meet notes write" on public.meet_notes for insert to authenticated
  with check (author_id = (select auth.uid()) and (athlete_id = (select auth.uid()) or private.is_coach_of(athlete_id)));
drop policy if exists "meet notes delete own" on public.meet_notes;
create policy "meet notes delete own" on public.meet_notes for delete to authenticated
  using (author_id = (select auth.uid()) and (athlete_id = (select auth.uid()) or private.is_coach_of(athlete_id)));

-- Meet plans now hold warm-ups, options, notes and the checklist. Keep one plan to a sane size.
alter table public.meet_plans drop constraint if exists meet_plans_size;
alter table public.meet_plans add constraint meet_plans_size check (octet_length(data::text) <= 400000) not valid;
