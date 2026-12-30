-- The server sends a request to every saved push address, so only accept the real push
-- services (Google, Apple, Mozilla, Microsoft). Before this, any https address was accepted
-- and a signed-in user could make the server contact a site of their choosing.
create or replace function private.is_push_host(u text) returns boolean
language sql immutable set search_path = '' as $$
  select u ~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)/[^\s]*$'
$$;

delete from public.push_subs where not private.is_push_host(endpoint);
alter table public.push_subs drop constraint if exists push_subs_known_host;
alter table public.push_subs add constraint push_subs_known_host check (private.is_push_host(endpoint));

create or replace function public.save_push_sub(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if length(p_endpoint) > 1000 or not coalesce(private.is_push_host(p_endpoint), false) then
    raise exception 'This browser''s notification service isn''t supported'; end if;
  insert into public.push_subs(endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
end $$;
revoke all on function public.save_push_sub(text, text, text) from public, anon;
grant execute on function public.save_push_sub(text, text, text) to authenticated, service_role;
