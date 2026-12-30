-- Each head coach can own one team. Plans and the free lifter allowance are per team, so
-- without this a coach could call the API directly and create several free teams. The app
-- and the license / gumroad-ping functions already assume one team per coach.
create unique index if not exists teams_one_per_coach on public.teams (coach_id);
