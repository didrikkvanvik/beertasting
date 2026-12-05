-- =====================================================================
-- Vurderingsoversikt for admin: lets the host fix a guest's dice score,
-- description or tags (or add/remove a rating) from the admin overview,
-- also after the beer is revealed. Guests stay locked by 0008.
--
-- Run once in Supabase → SQL Editor after 0001–0008. Safe to run again.
-- =====================================================================

create or replace function public.admin_set_rating(
  p_key text,
  p_participant_id uuid,
  p_beer_id uuid,
  p_score integer,
  p_comment text default null,
  p_tags text[] default '{}'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tags text[];
begin
  perform assert_admin(p_key);

  if p_score is null or p_score not between 1 and 6 then
    raise exception 'Terningkastet må være mellom 1 og 6' using errcode = 'P0001';
  end if;

  if not exists (select 1 from participants where id = p_participant_id) then
    raise exception 'Ukjent deltaker' using errcode = 'P0002';
  end if;

  if not exists (select 1 from beers where id = p_beer_id) then
    raise exception 'Ukjent øl' using errcode = 'P0002';
  end if;

  -- Same rules as submit_rating: short lowercase ids, no duplicates, max 8.
  select coalesce(array_agg(distinct tag), '{}') into v_tags
  from unnest(coalesce(p_tags, '{}')) as tag
  where tag ~ '^[a-z0-9-]{1,24}$';

  if cardinality(v_tags) > 8 then
    raise exception 'For mange stikkord' using errcode = 'P0001';
  end if;

  insert into ratings (participant_id, beer_id, score, comment, tags)
  values (p_participant_id, p_beer_id, p_score, nullif(btrim(p_comment), ''), v_tags)
  on conflict (participant_id, beer_id)
  do update set score = excluded.score, comment = excluded.comment, tags = excluded.tags, updated_at = now();
end;
$$;

create or replace function public.admin_delete_rating(p_key text, p_participant_id uuid, p_beer_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  delete from ratings where participant_id = p_participant_id and beer_id = p_beer_id;
end;
$$;

grant execute on function public.admin_set_rating(text, uuid, uuid, integer, text, text[]) to anon, authenticated;
grant execute on function public.admin_delete_rating(text, uuid, uuid) to anon, authenticated;
