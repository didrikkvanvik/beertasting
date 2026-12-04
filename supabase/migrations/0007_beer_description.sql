-- =====================================================================
-- Beskrivelse på øl: a short description per beer, shown to the guests
-- once the beer is revealed.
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
