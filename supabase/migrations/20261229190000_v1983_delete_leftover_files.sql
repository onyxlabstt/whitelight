-- Deleting a set or an account must also delete the files attached to it.

-- A lifter can delete voice notes and drawings that anyone (their coach) left on the lifter's own sets.
-- comments_media_own already guarantees a comment can only point at files in its author's own folder.
create or replace function private.is_media_on_my_set(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.comments c join public.sets s on s.id = c.set_id
                where (c.audio_path = path or c.image_path = path) and s.athlete_id = (select auth.uid()));
$$;
create policy "media delete on own sets" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and private.is_media_on_my_set(name));

-- Storage only deletes files the caller can also read. Without this, team logos could never be deleted.
create policy "brand read own team" on storage.objects for select to authenticated
  using (bucket_id = 'brand' and private.coaches_team(((storage.foldername(name))[1])::uuid));
