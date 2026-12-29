
create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null check (role in ('coach','athlete')),
  weight_class text,
  best_squat numeric, best_bench numeric, best_deadlift numeric,
  created_at timestamptz not null default now()
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  invite_code text not null unique default upper(substr(md5(random()::text),1,6)),
  created_at timestamptz not null default now()
);

create table public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  program_url text,
  meet_name text, meet_date date,
  monthly_fee numeric, paid_until date,
  coach_notes text,
  primary key (team_id, athlete_id)
);
create index on public.team_members(athlete_id);

create table public.sets (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  performed_on date not null default current_date,
  lift text not null,
  weight_kg numeric not null check (weight_kg >= 0),
  reps int not null check (reps > 0),
  rpe numeric check (rpe between 1 and 10),
  video_path text,
  notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.sets(athlete_id, created_at desc);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.sets(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.comments(set_id);

-- helpers (security definer, not exposed via API)
create or replace function private.is_coach_of(athlete uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.team_members tm join public.teams t on t.id = tm.team_id
                where tm.athlete_id = athlete and t.coach_id = (select auth.uid()));
$$;
create or replace function private.shares_team(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.team_members tm join public.teams t on t.id = tm.team_id
     where (tm.athlete_id = (select auth.uid()) and t.coach_id = other)
        or (tm.athlete_id = other and t.coach_id = (select auth.uid()))
        or (tm.athlete_id = other and exists(select 1 from public.team_members m2 where m2.team_id = tm.team_id and m2.athlete_id = (select auth.uid()))));
$$;
create or replace function private.can_see_set(sid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.sets s where s.id = sid
                and (s.athlete_id = (select auth.uid()) or private.is_coach_of(s.athlete_id)));
$$;
create or replace function private.is_team_coach(tid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.teams t where t.id = tid and t.coach_id = (select auth.uid()));
$$;
grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

-- profile auto-create on signup
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''),
          case when new.raw_user_meta_data->>'role' = 'coach' then 'coach' else 'athlete' end);
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.sets enable row level security;
alter table public.comments enable row level security;

create policy "profiles read own or teammates" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_team(id));
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "teams read" on public.teams for select to authenticated
  using (coach_id = (select auth.uid()) or exists(select 1 from public.team_members m where m.team_id = id and m.athlete_id = (select auth.uid())));
create policy "teams create by coach" on public.teams for insert to authenticated
  with check (coach_id = (select auth.uid()) and exists(select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'coach'));
create policy "teams update own" on public.teams for update to authenticated
  using (coach_id = (select auth.uid())) with check (coach_id = (select auth.uid()));
create policy "teams delete own" on public.teams for delete to authenticated
  using (coach_id = (select auth.uid()));

create policy "members read" on public.team_members for select to authenticated
  using (athlete_id = (select auth.uid()) or private.is_team_coach(team_id));
create policy "members coach update" on public.team_members for update to authenticated
  using (private.is_team_coach(team_id)) with check (private.is_team_coach(team_id));
create policy "members leave or remove" on public.team_members for delete to authenticated
  using (athlete_id = (select auth.uid()) or private.is_team_coach(team_id));

create policy "sets read" on public.sets for select to authenticated
  using (athlete_id = (select auth.uid()) or private.is_coach_of(athlete_id));
create policy "sets insert own" on public.sets for insert to authenticated
  with check (athlete_id = (select auth.uid()) and reviewed_at is null);
create policy "sets update own" on public.sets for update to authenticated
  using (athlete_id = (select auth.uid())) with check (athlete_id = (select auth.uid()));
create policy "sets delete own" on public.sets for delete to authenticated
  using (athlete_id = (select auth.uid()));

create policy "comments read" on public.comments for select to authenticated
  using (private.can_see_set(set_id));
create policy "comments write" on public.comments for insert to authenticated
  with check (author_id = (select auth.uid()) and private.can_see_set(set_id));
create policy "comments delete own" on public.comments for delete to authenticated
  using (author_id = (select auth.uid()));

-- athletes can't mark their own sets reviewed
create or replace function private.guard_set_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.reviewed_at is distinct from old.reviewed_at and not private.is_coach_of(old.athlete_id) then
    new.reviewed_at := old.reviewed_at;
  end if;
  return new;
end; $$;
create trigger sets_guard before update on public.sets for each row execute function private.guard_set_update();

-- RPCs
create or replace function public.join_team(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare tid uuid;
begin
  if (select auth.uid()) is null then raise exception 'Not signed in'; end if;
  select id into tid from public.teams where invite_code = upper(trim(code));
  if tid is null then raise exception 'That invite code doesn''t match a team'; end if;
  insert into public.team_members(team_id, athlete_id) values (tid, (select auth.uid()))
    on conflict do nothing;
  return tid;
end; $$;
revoke execute on function public.join_team(text) from anon, public;
grant execute on function public.join_team(text) to authenticated;

create or replace function public.mark_reviewed(sid uuid, reviewed boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.sets s set reviewed_at = case when reviewed then now() else null end
   where s.id = sid and private.is_coach_of(s.athlete_id);
  if not found then raise exception 'Not allowed'; end if;
end; $$;
revoke execute on function public.mark_reviewed(uuid, boolean) from anon, public;
grant execute on function public.mark_reviewed(uuid, boolean) to authenticated;

-- storage bucket for clips (private)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clips','clips', false, 104857600, array['video/mp4','video/quicktime','video/webm','video/3gpp','video/x-m4v'])
on conflict (id) do nothing;

create policy "clips upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'clips' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "clips read own or coach" on storage.objects for select to authenticated
  using (bucket_id = 'clips' and ((storage.foldername(name))[1] = (select auth.uid())::text
         or private.is_coach_of(((storage.foldername(name))[1])::uuid)));
create policy "clips delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'clips' and (storage.foldername(name))[1] = (select auth.uid())::text);
