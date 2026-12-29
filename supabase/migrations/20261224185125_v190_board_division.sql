alter table public.profiles add column if not exists division text check (division in ('M','F'));
drop function public.team_board();
create function public.team_board() returns table(athlete_id uuid, full_name text, weight_class text, division text, total numeric, bodyweight numeric, is_me boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.weight_class, p.division, (p.best_squat + p.best_bench + p.best_deadlift),
         (select b.kg from public.bodyweights b where b.athlete_id = p.id order by b.on_date desc limit 1), p.id = (select auth.uid())
  from public.team_members m join public.profiles p on p.id = m.athlete_id
  where m.team_id in (select private.my_teams())
    and (p.show_on_board or p.id = (select auth.uid()) or private.coaches_team(m.team_id))
    and p.best_squat is not null and p.best_bench is not null and p.best_deadlift is not null;
$$;
revoke execute on function public.team_board() from public, anon;
grant execute on function public.team_board() to authenticated;
