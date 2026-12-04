-- =====================================================================
-- Gjett ølen: guests guess which beer is in the glass during blind tasting
--
-- Run once in Supabase → SQL Editor after 0001_init.sql and 0002_avatars.sql.
--
-- One guess per guest per beer, picked from the evening's beers plus any
-- decoys ("lure øl") the admin adds. Decoys only exist in the guess list:
-- they are never tasted, rated or shown in the results.
-- Guesses are only accepted while the beer is the current one, the session
-- is blind and the beer has not been revealed. Scoring happens in the app:
-- a guess is correct when guessed_id = beer_id.
-- =====================================================================

create table if not exists public.decoys (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  brewery     text check (char_length(brewery) <= 80),
  created_at  timestamptz not null default now()
);

-- guessed_id is a beer id or a decoy id, so it has no foreign key.
create table if not exists public.guesses (
  participant_id  uuid not null references public.participants (id) on delete cascade,
  beer_id         uuid not null references public.beers (id) on delete cascade,
  guessed_id      uuid not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  primary key (participant_id, beer_id)
);

alter table public.decoys enable row level security;
alter table public.guesses enable row level security;

drop policy if exists "read decoys" on public.decoys;
create policy "read decoys" on public.decoys for select to anon, authenticated using (true);

drop policy if exists "read guesses" on public.guesses;
create policy "read guesses" on public.guesses for select to anon, authenticated using (true);

grant select on public.decoys, public.guesses to anon, authenticated;
revoke insert, update, delete on public.decoys, public.guesses from anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['decoys', 'guesses'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

create or replace function public.submit_guess(
  p_participant_id uuid,
  p_beer_id uuid,
  p_guessed_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session session%rowtype;
begin
  select * into v_session from session where id = 1;

  if v_session.status <> 'tasting'
    or not v_session.blind
    or v_session.current_beer_id is distinct from p_beer_id
    or exists (select 1 from beers where id = p_beer_id and revealed) then
    raise exception 'Gjetting er stengt for denne ølen' using errcode = 'P0001';
  end if;

  if not exists (select 1 from participants where id = p_participant_id) then
    raise exception 'Ukjent deltaker' using errcode = 'P0002';
  end if;

  if not exists (select 1 from beers where id = p_guessed_id)
    and not exists (select 1 from decoys where id = p_guessed_id) then
    raise exception 'Ukjent øl' using errcode = 'P0002';
  end if;

  insert into guesses (participant_id, beer_id, guessed_id)
  values (p_participant_id, p_beer_id, p_guessed_id)
  on conflict (participant_id, beer_id)
  do update set guessed_id = excluded.guessed_id, updated_at = now();
end;
$$;

-- Decoys: admin-only, they never affect ratings or results.
create or replace function public.admin_upsert_decoy(
  p_key text,
  p_id uuid,
  p_name text,
  p_brewery text default null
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
    insert into decoys (name, brewery)
    values (btrim(p_name), nullif(btrim(p_brewery), ''))
    returning id into v_id;
  else
    update decoys set name = btrim(p_name), brewery = nullif(btrim(p_brewery), '')
    where id = p_id
    returning id into v_id;
  end if;
  return v_id;
end;
$$;

create or replace function public.admin_delete_decoy(p_key text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  delete from guesses where guessed_id = p_id;
  delete from decoys where id = p_id;
end;
$$;

-- Resetting the evening now clears guesses too.
create or replace function public.admin_reset(p_key text, p_clear_participants boolean default false)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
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

grant execute on function
  public.submit_guess(uuid, uuid, uuid),
  public.admin_upsert_decoy(text, uuid, text, text),
  public.admin_delete_decoy(text, uuid)
to anon, authenticated;
