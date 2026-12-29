-- v1.9.9.1: record how many sets the lifter did at a given weight.
--
-- Each public.sets row is one logged lift (weight, reps, RPE, optional video).
-- set_count lets the lifter say how many sets they performed at that weight, so
-- the coach sees e.g. "200 kg x 5 x 3 sets" instead of just "200 kg x 5".
-- Defaults to 1 so every existing row and any client that omits it stays valid.
alter table public.sets
  add column if not exists set_count int not null default 1 check (set_count > 0 and set_count <= 99);
