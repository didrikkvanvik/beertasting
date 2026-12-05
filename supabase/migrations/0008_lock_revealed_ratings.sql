-- =====================================================================
-- Lås vurderingen når ølen er avslørt: once the admin reveals a beer,
-- guests can no longer change its dice score, description or tags.
--
-- The app already hides the form after reveal; this makes the server refuse
-- late writes too (an old tab, a slow phone, a hand-made API call).
--
-- Run once in Supabase → SQL Editor after 0001–0007. Safe to run again.
-- =====================================================================

create or replace function public.submit_rating(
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
  v_session session%rowtype;
  v_tags text[];
begin
  select * into v_session from session where id = 1;

  if v_session.status <> 'tasting' or v_session.current_beer_id is distinct from p_beer_id then
    raise exception 'Denne ølen er ikke åpen for rating lenger' using errcode = 'P0001';
  end if;

  if exists (select 1 from beers where id = p_beer_id and revealed) then
    raise exception 'Ølen er avslørt, vurderingen er låst' using errcode = 'P0001';
  end if;

  if not exists (select 1 from participants where id = p_participant_id) then
    raise exception 'Ukjent deltaker' using errcode = 'P0002';
  end if;

  -- Keep only short, lowercase ids, without duplicates, max 8.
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

grant execute on function public.submit_rating(uuid, uuid, integer, text, text[]) to anon, authenticated;
