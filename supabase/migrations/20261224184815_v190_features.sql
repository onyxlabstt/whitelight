-- ===== assistant coaches (v1.9) =====
alter table public.teams add column if not exists coach_code text unique default upper(substr(md5(random()::text), 1, 6)),
  add column if not exists brand_color text, add column if not exists logo_path text;
update public.teams set coach_code = upper(substr(md5(random()::text || id::text), 1, 6)) where coach_code is null;

create table public.team_coaches(
  team_id uuid not null references public.teams(id) on delete cascade,
  coach_id uuid not null references public.profiles(id) on delete cascade,
  added_at timestamptz not null default now(), primary key(team_id, coach_id));
create index team_coaches_coach on public.team_coaches(coach_id);
alter table public.team_coaches enable row level security;

create or replace function private.coaches_team(tid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.teams t where t.id = tid and t.coach_id = (select auth.uid()))
      or exists(select 1 from public.team_coaches c where c.team_id = tid and c.coach_id = (select auth.uid()));
$$;
create or replace function private.is_team_coach(tid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.coaches_team(tid);
$$;
create or replace function private.is_coach_of(athlete uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.team_members tm where tm.athlete_id = athlete and private.coaches_team(tm.team_id));
$$;
create or replace function private.my_teams() returns setof uuid language sql stable security definer set search_path = '' as $$
  select id from public.teams where coach_id = (select auth.uid())
  union select team_id from public.team_coaches where coach_id = (select auth.uid())
  union select team_id from public.team_members where athlete_id = (select auth.uid());
$$;
create or replace function private.in_team(tid uuid, who uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.teams where id = tid and coach_id = who)
      or exists(select 1 from public.team_coaches where team_id = tid and coach_id = who)
      or exists(select 1 from public.team_members where team_id = tid and athlete_id = who);
$$;
create or replace function private.shares_team(other uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from private.my_teams() t where private.in_team(t, other));
$$;

create policy "team coaches read" on public.team_coaches for select using (private.coaches_team(team_id));
create policy "team coaches remove" on public.team_coaches for delete using (
  coach_id = (select auth.uid()) or exists(select 1 from public.teams t where t.id = team_id and t.coach_id = (select auth.uid())));
drop policy "teams read" on public.teams;
create policy "teams read" on public.teams for select using (id in (select private.my_teams()));
drop policy "members read" on public.team_members;
create policy "members read" on public.team_members for select using (athlete_id = (select auth.uid()) or private.is_team_coach(team_id));

create or replace function public.join_as_coach(code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare tid uuid;
begin
  if (select auth.uid()) is null then raise exception 'Not signed in'; end if;
  if not exists(select 1 from public.profiles where id = (select auth.uid()) and role = 'coach') then raise exception 'Only coach accounts can join as a coach'; end if;
  select id into tid from public.teams where coach_code = upper(trim(code));
  if tid is null then raise exception 'That coach code doesn''t match a team'; end if;
  if exists(select 1 from public.teams where id = tid and coach_id = (select auth.uid())) then return tid; end if;
  insert into public.team_coaches(team_id, coach_id) values (tid, (select auth.uid())) on conflict do nothing;
  return tid;
end $$;
revoke execute on function public.join_as_coach(text) from public, anon;
grant execute on function public.join_as_coach(text) to authenticated;

-- ===== sets: star, plan link, cleaned clips =====
alter table public.sets add column if not exists starred boolean not null default false,
  add column if not exists plan_ref text, add column if not exists video_deleted boolean not null default false;
create or replace function private.guard_set_update() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_coach_of(old.athlete_id) then
    new.reviewed_at := old.reviewed_at; new.verdict := old.verdict; new.is_pr := old.is_pr; new.pr_prev := old.pr_prev;
    new.starred := old.starred; new.video_deleted := old.video_deleted;
  end if;
  return new;
end $$;
drop policy "sets insert own" on public.sets;
create policy "sets insert own" on public.sets for insert with check (athlete_id = (select auth.uid()) and reviewed_at is null and verdict is null and is_pr = false and pr_prev is null and starred = false and video_deleted = false);
create policy "sets coach update" on public.sets for update using (private.is_coach_of(athlete_id)) with check (private.is_coach_of(athlete_id));

-- ===== comments: voice notes, drawings, video timestamps (v1.3/v1.8) =====
alter table public.comments add column if not exists audio_path text, add column if not exists image_path text, add column if not exists video_t numeric;
alter table public.comments drop constraint comments_body_check;
alter table public.comments alter column body set default '';
alter table public.comments add constraint comments_body_check check (length(body) <= 2000 and (length(body) >= 1 or audio_path is not null or image_path is not null));

-- ===== unread tracking (v1.3) =====
create table public.set_reads(user_id uuid not null references public.profiles(id) on delete cascade,
  set_id uuid not null references public.sets(id) on delete cascade, read_at timestamptz not null default now(), primary key(user_id, set_id));
alter table public.set_reads enable row level security;
create policy "reads own" on public.set_reads for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and private.can_see_set(set_id));

-- ===== meet prep (v1.5) =====
create table public.meet_plans(athlete_id uuid primary key references public.profiles(id) on delete cascade,
  data jsonb not null default '{}'::jsonb, approved boolean not null default false, approved_at timestamptz, updated_at timestamptz not null default now());
alter table public.meet_plans enable row level security;
create policy "plans read" on public.meet_plans for select using (athlete_id = (select auth.uid()) or private.is_coach_of(athlete_id));
create policy "plans insert" on public.meet_plans for insert with check ((athlete_id = (select auth.uid()) and approved = false) or private.is_coach_of(athlete_id));
create policy "plans update" on public.meet_plans for update using (athlete_id = (select auth.uid()) or private.is_coach_of(athlete_id)) with check (athlete_id = (select auth.uid()) or private.is_coach_of(athlete_id));
create or replace function private.guard_plan() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if private.is_coach_of(new.athlete_id) then
    if new.approved and not coalesce(old.approved, false) then new.approved_at := now(); end if;
  else
    if new.data->'plan' is distinct from old.data->'plan' then new.approved := false; new.approved_at := null;
    else new.approved := old.approved; new.approved_at := old.approved_at; end if;
  end if;
  return new;
end $$;
create trigger guard_plan before update on public.meet_plans for each row execute function private.guard_plan();

create table public.bodyweights(id uuid primary key default gen_random_uuid(), athlete_id uuid not null references public.profiles(id) on delete cascade,
  on_date date not null, kg numeric not null check (kg > 20 and kg < 400), unique(athlete_id, on_date));
alter table public.bodyweights enable row level security;
create policy "bw own" on public.bodyweights for all using (athlete_id = (select auth.uid())) with check (athlete_id = (select auth.uid()));
create policy "bw coach read" on public.bodyweights for select using (private.is_coach_of(athlete_id));

-- ===== programming (v1.7) =====
create table public.programs(id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams(id) on delete cascade,
  name text not null check (length(name) between 1 and 80), data jsonb not null default '{"weeks":[]}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.programs enable row level security;
alter table public.team_members add column if not exists program_id uuid references public.programs(id) on delete set null,
  add column if not exists program_start date;
create policy "programs coach" on public.programs for all using (private.coaches_team(team_id)) with check (private.coaches_team(team_id));
create policy "programs assigned read" on public.programs for select using (exists(select 1 from public.team_members m where m.program_id = programs.id and m.athlete_id = (select auth.uid())));

-- ===== announcements + leaderboard (v1.9) =====
create table public.announcements(id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade, body text not null check (length(body) between 1 and 1000), created_at timestamptz not null default now());
create index announcements_team on public.announcements(team_id, created_at desc);
alter table public.announcements enable row level security;
create policy "ann read" on public.announcements for select using (team_id in (select private.my_teams()));
create policy "ann write" on public.announcements for insert with check (author_id = (select auth.uid()) and private.coaches_team(team_id));
create policy "ann delete" on public.announcements for delete using (author_id = (select auth.uid()) or private.coaches_team(team_id));

alter table public.profiles add column if not exists show_on_board boolean not null default false;
create or replace function public.team_board() returns table(athlete_id uuid, full_name text, weight_class text, total numeric, bodyweight numeric, is_me boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.weight_class, (p.best_squat + p.best_bench + p.best_deadlift),
         (select b.kg from public.bodyweights b where b.athlete_id = p.id order by b.on_date desc limit 1), p.id = (select auth.uid())
  from public.team_members m join public.profiles p on p.id = m.athlete_id
  where m.team_id in (select private.my_teams())
    and (p.show_on_board or p.id = (select auth.uid()))
    and p.best_squat is not null and p.best_bench is not null and p.best_deadlift is not null;
$$;
revoke execute on function public.team_board() from public, anon;
grant execute on function public.team_board() to authenticated;

-- ===== storage: voice notes + drawings, team logos =====
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values
  ('media', 'media', false, 10485760, array['audio/mp4','audio/webm','audio/mpeg','audio/aac','audio/ogg','audio/x-m4a','image/jpeg','image/png','image/webp']),
  ('brand', 'brand', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create or replace function private.can_see_media(path text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.comments c where (c.audio_path = path or c.image_path = path) and private.can_see_set(c.set_id));
$$;
create policy "media upload own" on storage.objects for insert with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "media read" on storage.objects for select using (bucket_id = 'media' and ((storage.foldername(name))[1] = (select auth.uid())::text or private.can_see_media(name)));
create policy "media delete own" on storage.objects for delete using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "brand write" on storage.objects for insert with check (bucket_id = 'brand' and private.coaches_team(((storage.foldername(name))[1])::uuid));
create policy "brand update" on storage.objects for update using (bucket_id = 'brand' and private.coaches_team(((storage.foldername(name))[1])::uuid));
create policy "brand delete" on storage.objects for delete using (bucket_id = 'brand' and private.coaches_team(((storage.foldername(name))[1])::uuid));
-- coaches (head or assistant) can delete their lifters' clips for cleanup
create policy "clips coach delete" on storage.objects for delete using (bucket_id = 'clips' and private.is_coach_of(((storage.foldername(name))[1])::uuid));
