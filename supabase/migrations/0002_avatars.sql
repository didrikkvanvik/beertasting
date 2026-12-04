-- =====================================================================
-- Selfies / profilbilder for deltakerne
--
-- Run once in Supabase → SQL Editor after 0001_init.sql.
--
-- Images are uploaded straight from the phone to a public Storage bucket
-- ("avatars"). Guests may only ADD small JPEG files with random names;
-- they cannot list, overwrite or delete anything.
-- =====================================================================

alter table public.participants
  add column if not exists avatar_path text
    check (avatar_path ~ '^[0-9a-f-]{36}\.jpg$');

-- Public bucket: max 512 kB, JPEG only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "guests upload avatars" on storage.objects;
create policy "guests upload avatars" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'avatars' and name ~ '^[0-9a-f-]{36}\.jpg$');

-- ---------------------------------------------------------------------
-- RPC: join with an optional photo, or set/change the photo later
-- ---------------------------------------------------------------------

drop function if exists public.join_session(text);

create or replace function public.join_session(p_name text, p_avatar_path text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into participants (name, avatar_path)
  values (btrim(p_name), nullif(p_avatar_path, ''))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.set_avatar(p_participant_id uuid, p_avatar_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update participants set avatar_path = nullif(p_avatar_path, '') where id = p_participant_id;
  if not found then
    raise exception 'Ukjent deltaker' using errcode = 'P0002';
  end if;
end;
$$;

grant execute on function
  public.join_session(text, text),
  public.set_avatar(uuid, text)
to anon, authenticated;
