-- =====================================================================
-- Beskrivelse og bilde på øl: a short description and a photo per beer,
-- shown to the guests once the beer is revealed.
--
-- Photos are uploaded from the admin's phone to the public Storage bucket
-- "beer-photos" (JPEG only, random file names, no listing or overwriting),
-- then attached to the beer with admin_set_beer_photo, which needs the admin key.
--
-- Run once in Supabase → SQL Editor after 0001–0006.
-- =====================================================================

alter table public.beers add column if not exists description text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'beers_description_length') then
    alter table public.beers
      add constraint beers_description_length check (char_length(description) <= 300);
  end if;
end $$;

alter table public.beers
  add column if not exists photo_path text
    check (photo_path ~ '^[0-9a-f-]{36}\.jpg$');

-- Public bucket: max 1 MB, JPEG only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('beer-photos', 'beer-photos', true, 1048576, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "upload beer photos" on storage.objects;
create policy "upload beer photos" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'beer-photos' and name ~ '^[0-9a-f-]{36}\.jpg$');

-- Replace the six-argument version, so calls with or without p_description are unambiguous.
drop function if exists public.admin_upsert_beer(text, uuid, text, text, text, numeric);

create or replace function public.admin_upsert_beer(
  p_key text,
  p_id uuid,
  p_name text,
  p_brewery text default null,
  p_style text default null,
  p_abv numeric default null,
  p_description text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  perform assert_admin(p_key);

  if p_id is null then
    insert into beers (position, name, brewery, style, abv, description)
    values (
      coalesce((select max(position) + 1 from beers), 1),
      btrim(p_name),
      nullif(btrim(p_brewery), ''),
      nullif(btrim(p_style), ''),
      p_abv,
      nullif(btrim(p_description), '')
    )
    returning id into v_id;
  else
    update beers
    set name = btrim(p_name),
        brewery = nullif(btrim(p_brewery), ''),
        style = nullif(btrim(p_style), ''),
        abv = p_abv,
        description = nullif(btrim(p_description), '')
    where id = p_id
    returning id into v_id;
  end if;

  return v_id;
end;
$$;

grant execute on function public.admin_upsert_beer(text, uuid, text, text, text, numeric, text) to anon, authenticated;

-- Attach a photo to a beer, or remove it with p_path = null.
create or replace function public.admin_set_beer_photo(p_key text, p_id uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  update beers set photo_path = nullif(p_path, '') where id = p_id;
  if not found then
    raise exception 'Ukjent øl' using errcode = 'P0002';
  end if;
end;
$$;

grant execute on function public.admin_set_beer_photo(text, uuid, text) to anon, authenticated;
