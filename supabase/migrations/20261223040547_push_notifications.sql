create table public.push_subs(
  endpoint text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  p256dh text not null, auth text not null,
  created_at timestamptz not null default now());
create index push_subs_user on public.push_subs(user_id);
alter table public.push_subs enable row level security;
create policy "push own read" on public.push_subs for select using (user_id = (select auth.uid()));
create policy "push own delete" on public.push_subs for delete using (user_id = (select auth.uid()));
create table public.app_secrets(name text primary key, value text not null);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from anon, authenticated;
-- Repo copy: the private push key (vapid_private) is left out. See supabase/README.md.
insert into public.app_secrets values ('vapid_public','BJcAm6FytdEPnAI4aHjNMFf5SpUhOJ4kS4tWI6fz85FtL3E7WJMfF-MaBSwLiHKsoEYmHYPpuGFqzTGFRq2h0AQ'),('vapid_subject','https://whitelight-app.netlify.app');
create or replace function public.save_push_sub(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 then raise exception 'Bad endpoint'; end if;
  insert into public.push_subs(endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
end $$;
revoke execute on function public.save_push_sub(text,text,text) from public, anon;
grant execute on function public.save_push_sub(text,text,text) to authenticated;
