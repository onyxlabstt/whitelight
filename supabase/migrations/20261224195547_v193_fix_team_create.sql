-- Creating a team returns the new row; the read rule must see a team the coach owns directly,
-- not only through the helper (which can't see a row created in the same statement).
drop policy "teams read" on public.teams;
create policy "teams read" on public.teams for select using (coach_id = (select auth.uid()) or id in (select private.my_teams()));
