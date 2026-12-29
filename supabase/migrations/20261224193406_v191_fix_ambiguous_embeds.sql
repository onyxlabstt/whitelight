-- set_reads looked like a link table between sets and profiles, which made "sets -> profiles" ambiguous for the API.
alter table public.set_reads drop constraint set_reads_user_id_fkey;
alter table public.set_reads add constraint set_reads_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;
-- same issue for teams <-> profiles through team_coaches: give it its own id so it isn't treated as a link table
alter table public.team_coaches drop constraint team_coaches_pkey;
alter table public.team_coaches add column id uuid not null default gen_random_uuid() primary key;
alter table public.team_coaches add constraint team_coaches_team_coach_key unique (team_id, coach_id);
notify pgrst, 'reload schema';
