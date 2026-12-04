-- =====================================================================
-- Påminnelser: the admin can nudge guests who haven't rated (or written a
-- note for) the current beer. Each nudge is a row the guest's phone picks
-- up through realtime and shows as an animated banner.
--
-- Run once in Supabase → SQL Editor after 0001–0004.
-- =====================================================================

create table if not exists public.nudges (
  id              uuid primary key default gen_random_uuid(),
  participant_id  uuid not null references public.participants (id) on delete cascade,
  beer_id         uuid not null references public.beers (id) on delete cascade,
  created_at      timestamptz not null default now()
);

create index if not exists nudges_participant_idx on public.nudges (participant_id, created_at desc);

alter table public.nudges enable row level security;

drop policy if exists "read nudges" on public.nudges;
create policy "read nudges" on public.nudges for select to anon, authenticated using (true);

grant select on public.nudges to anon, authenticated;
revoke insert, update, delete on public.nudges from anon, authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'nudges'
  ) then
    alter publication supabase_realtime add table public.nudges;
  end if;
end $$;

-- Nudge the given guests about the beer that is being tasted right now.
create or replace function public.admin_nudge(p_key text, p_participant_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_beer uuid;
  v_count integer;
begin
  perform assert_admin(p_key);
  select current_beer_id into v_beer from session where id = 1 and status = 'tasting';
  if v_beer is null then
    raise exception 'Ingen øl smakes akkurat nå' using errcode = 'P0001';
  end if;

  insert into nudges (participant_id, beer_id)
  select p.id, v_beer from participants p where p.id = any (p_participant_ids);
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Resetting the evening clears nudges too (ratings, guesses and nudges go together).
create or replace function public.admin_reset(p_key text, p_clear_participants boolean default false)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  delete from nudges where true;
  delete from guesses where true;
  delete from ratings where true;
  if p_clear_participants then
    delete from participants where true;
  end if;
  update beers set revealed = false where true;
  update session
  set status = 'lobby', current_beer_id = null, awards_revealed = 0, updated_at = now()
  where id = 1;
end;
$$;

grant execute on function public.admin_nudge(text, uuid[]) to anon, authenticated;
