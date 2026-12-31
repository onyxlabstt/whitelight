-- v1.99.6 security review (31 Dec 2026)

-- 1. How often each person may do something. A counter, not a count of rows: deleting or backdating rows doesn't reset it.
create table private.rate_counts (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null, slot timestamptz not null, n int not null default 1,
  primary key (user_id, kind, slot));
alter table private.rate_counts enable row level security;
alter table private.join_attempts enable row level security;
revoke all on private.rate_counts, private.join_attempts from public, anon, authenticated;

create function private.use_rate(uid uuid, k text, max_n int, secs int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare c int;
begin
  delete from private.rate_counts where user_id = uid and slot < now() - interval '2 days';
  insert into private.rate_counts as r (user_id, kind, slot)
    values (uid, k, to_timestamp(floor(extract(epoch from now()) / secs) * secs))
    on conflict (user_id, kind, slot) do update set n = r.n + 1 returning n into c;
  return c <= max_n;
end $$;
revoke execute on function private.use_rate(uuid, text, int, int) from public, anon, authenticated;

-- For the server functions only: true while the person is under the limit.
create function public.take_try(p_user uuid, p_kind text, p_max int, p_secs int) returns boolean
language sql security definer set search_path = '' as $$ select private.use_rate(p_user, p_kind, p_max, p_secs) $$;
revoke execute on function public.take_try(uuid, text, int, int) from public, anon, authenticated;
grant execute on function public.take_try(uuid, text, int, int) to service_role;

create function private.cap_inserts() returns trigger
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is not null and not private.use_rate(uid, tg_table_name, tg_argv[0]::int, tg_argv[1]::int) then
    raise exception 'That''s a lot in a short time. Wait a bit and try again.'; end if;
  return new;
end $$;
revoke execute on function private.cap_inserts() from public, anon, authenticated;
create trigger a_cap before insert on public.sets for each row execute function private.cap_inserts(100, 3600);
create trigger a_cap before insert on public.comments for each row execute function private.cap_inserts(300, 3600);
create trigger a_cap before insert on public.announcements for each row execute function private.cap_inserts(20, 86400);
create trigger a_cap before insert on public.meet_notes for each row execute function private.cap_inserts(60, 3600);
create trigger a_cap before insert on public.programs for each row execute function private.cap_inserts(60, 3600);
create trigger a_cap before insert on public.bodyweights for each row execute function private.cap_inserts(60, 3600);

-- 2. Uploads per folder per day: 100 videos, 300 voice notes and drawings, 20 logos.
create function private.upload_ok(b text, n text) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < case b when 'clips' then 100 when 'media' then 300 else 20 end
  from storage.objects o
  where o.bucket_id = b and starts_with(o.name, split_part(n, '/', 1) || '/') and o.created_at > now() - interval '1 day';
$$;
revoke execute on function private.upload_ok(text, text) from public, anon;
grant execute on function private.upload_ok(text, text) to authenticated;
create policy "upload caps" on storage.objects as restrictive for insert to authenticated
  with check (private.upload_ok(bucket_id, name));

-- 3. Longest text each box may hold (there was no limit on these).
alter table public.profiles add constraint profiles_text_len check (char_length(full_name) <= 80 and coalesce(char_length(weight_class), 0) <= 30);
alter table public.sets add constraint sets_text_len check (char_length(lift) <= 80 and coalesce(char_length(notes), 0) <= 2000 and coalesce(char_length(plan_ref), 0) <= 200);
alter table public.teams add constraint teams_text_len check (char_length(name) <= 80 and coalesce(char_length(logo_path), 0) <= 200);
alter table public.team_members add constraint team_members_text_len check (coalesce(char_length(program_url), 0) <= 1000 and coalesce(char_length(meet_name), 0) <= 80);
alter table public.member_notes add constraint member_notes_text_len check (coalesce(char_length(notes), 0) <= 5000);
alter table public.programs add constraint programs_data_len check (octet_length(data::text) <= 400000);
alter table public.push_subs add constraint push_subs_text_len check (char_length(endpoint) <= 1000 and char_length(p256dh) <= 200 and char_length(auth) <= 100);

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, full_name, role)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', ''), 80),
          case when new.raw_user_meta_data->>'role' = 'coach' then 'coach' else 'athlete' end);
  return new;
end $$;

-- each person keeps their 10 newest devices for notifications
create function private.trim_push_subs() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.push_subs where endpoint in
    (select endpoint from public.push_subs where user_id = new.user_id and endpoint <> new.endpoint order by created_at desc offset 9);
  return null;
end $$;
revoke execute on function private.trim_push_subs() from public, anon, authenticated;
create trigger trim_push_subs after insert on public.push_subs for each row execute function private.trim_push_subs();

-- 4. A paid plan only counts for new lifters if Gumroad confirmed it in the last 7 days. The head coach's app
--    re-checks daily, but someone could stop their app from asking, cancel, and keep the bigger limit.
create or replace function public.join_team(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare t public.teams; n int; uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if (select count(*) from private.join_attempts where user_id = uid and not ok and at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many tries. Wait an hour and try again.'; end if;
  select * into t from public.teams where invite_code = upper(trim(code)) for update;
  if t.id is null then insert into private.join_attempts(user_id, ok) values (uid, false); return null; end if;
  if exists(select 1 from public.team_members where team_id = t.id and athlete_id = uid) then return t.id; end if;
  if exists(select 1 from public.team_members where athlete_id = uid) then
    raise exception 'You''re already on a team. Ask your current coach to remove you first.'; end if;
  select count(*) into n from public.team_members where team_id = t.id;
  if not t.comp and n >= t.plan_limit then raise exception 'This team is full. Ask your coach to upgrade their WhiteLight plan.'; end if;
  if not t.comp and n >= 3 and t.license_key is not null and coalesce(t.license_checked_at, '-infinity') < now() - interval '7 days' then
    raise exception 'This team''s plan needs a quick check. Ask your head coach to open WhiteLight, then try again.'; end if;
  insert into public.team_members(team_id, athlete_id) values (t.id, uid) on conflict do nothing;
  insert into private.join_attempts(user_id, ok) values (uid, true);
  return t.id;
end $$;

-- 5. With two-factor on, a stolen password alone can't delete the account (and the whole team with it).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if (select auth.jwt()->>'aal') is distinct from 'aal2'
     and exists(select 1 from auth.mfa_factors where user_id = uid and status::text = 'verified') then
    raise exception 'Enter your two-factor code first'; end if;
  delete from public.notify_log where item_id in (
    select id from public.sets where athlete_id = uid
    union all select c.id from public.comments c where c.author_id = uid or c.set_id in (select id from public.sets where athlete_id = uid)
    union all select a.id from public.announcements a where a.author_id = uid or a.team_id in (select id from public.teams where coach_id = uid));
  delete from public.gumroad_pings where team_id in (select id from public.teams where coach_id = uid);
  delete from private.join_attempts where user_id = uid;
  delete from auth.users where id = uid;
end $$;

-- 6. Coach notes only about lifters on that coach's own team.
drop policy "coaches only" on public.member_notes;
create policy "coaches only" on public.member_notes for all to authenticated
  using (private.coaches_team(team_id))
  with check (private.coaches_team(team_id) and exists(select 1 from public.team_members m
    where m.team_id = member_notes.team_id and m.athlete_id = member_notes.athlete_id));

-- 7. Rights the app never uses. Emptying a table ignores row level security, so nobody signed in should hold it.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
