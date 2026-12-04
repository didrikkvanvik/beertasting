-- =====================================================================
-- Juleølsmaking – database schema
--
-- Run this whole file once in Supabase → SQL Editor → "New query" → Run.
-- It is idempotent-ish for a fresh project; to start over, run
-- supabase/reset.sql first.
--
-- Security model (no login needed):
--   * Everyone (the public "anon" key) can READ session, beers,
--     participants and ratings. That is what the guests' phones need.
--   * Nobody can write to the tables directly. All writes go through
--     SECURITY DEFINER functions (RPC):
--       - join_session / submit_rating: open to guests, but validated
--         (rating only the current beer, score 1–6, comment length …).
--       - admin_*: require the secret admin key stored in app_secret,
--         a table the anon key cannot read.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table if not exists public.beers (
  id          uuid primary key default gen_random_uuid(),
  position    integer not null,
  name        text not null check (char_length(name) between 1 and 80),
  brewery     text check (char_length(brewery) <= 80),
  style       text check (char_length(style) <= 60),
  abv         numeric(4, 1) check (abv >= 0 and abv <= 99),
  revealed    boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.session (
  id               integer primary key default 1 check (id = 1),
  status           text not null default 'lobby'
                     check (status in ('lobby', 'tasting', 'results')),
  current_beer_id  uuid references public.beers (id) on delete set null,
  blind            boolean not null default true,
  awards_revealed  integer not null default 0 check (awards_revealed >= 0),
  updated_at       timestamptz not null default now()
);

create table if not exists public.participants (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 40),
  created_at  timestamptz not null default now()
);

create table if not exists public.ratings (
  participant_id  uuid not null references public.participants (id) on delete cascade,
  beer_id         uuid not null references public.beers (id) on delete cascade,
  score           smallint not null check (score between 1 and 6),
  comment         text check (char_length(comment) <= 280),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  primary key (participant_id, beer_id)
);

-- Holds the admin key. No RLS policy + revoked grants = invisible to guests.
create table if not exists public.app_secret (
  id         integer primary key default 1 check (id = 1),
  admin_key  text not null check (char_length(admin_key) >= 8)
);

insert into public.session (id) values (1) on conflict (id) do nothing;

-- ⚠️  CHANGE THIS before running (min. 8 characters). It becomes ?admin=<key>.
insert into public.app_secret (id, admin_key)
values (1, 'bytt-meg-ut-julenisse')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Row Level Security: read-only for everyone, no direct writes
-- ---------------------------------------------------------------------

alter table public.beers        enable row level security;
alter table public.session      enable row level security;
alter table public.participants enable row level security;
alter table public.ratings      enable row level security;
alter table public.app_secret   enable row level security;

drop policy if exists "read beers" on public.beers;
create policy "read beers" on public.beers for select to anon, authenticated using (true);

drop policy if exists "read session" on public.session;
create policy "read session" on public.session for select to anon, authenticated using (true);

drop policy if exists "read participants" on public.participants;
create policy "read participants" on public.participants for select to anon, authenticated using (true);

drop policy if exists "read ratings" on public.ratings;
create policy "read ratings" on public.ratings for select to anon, authenticated using (true);

grant usage on schema public to anon, authenticated;
grant select on public.beers, public.session, public.participants, public.ratings
  to anon, authenticated;
revoke all on public.app_secret from anon, authenticated;
revoke insert, update, delete on public.beers, public.session, public.participants, public.ratings
  from anon, authenticated;

-- ---------------------------------------------------------------------
-- Realtime: broadcast row changes to the phones
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['beers', 'session', 'participants', 'ratings'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------

create or replace function public.assert_admin(p_key text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from app_secret where id = 1 and admin_key = p_key) then
    raise exception 'Feil admin-nøkkel' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.touch_session()
returns void
language sql
security definer
set search_path = public
as $$
  update session set updated_at = now() where id = 1;
$$;

-- ---------------------------------------------------------------------
-- Guest functions
-- ---------------------------------------------------------------------

create or replace function public.join_session(p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into participants (name) values (btrim(p_name)) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.submit_rating(
  p_participant_id uuid,
  p_beer_id uuid,
  p_score integer,
  p_comment text default null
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

  if v_session.status <> 'tasting' or v_session.current_beer_id is distinct from p_beer_id then
    raise exception 'Denne ølen er ikke åpen for rating lenger' using errcode = 'P0001';
  end if;

  if not exists (select 1 from participants where id = p_participant_id) then
    raise exception 'Ukjent deltaker' using errcode = 'P0002';
  end if;

  insert into ratings (participant_id, beer_id, score, comment)
  values (p_participant_id, p_beer_id, p_score, nullif(btrim(p_comment), ''))
  on conflict (participant_id, beer_id)
  do update set score = excluded.score, comment = excluded.comment, updated_at = now();
end;
$$;

-- ---------------------------------------------------------------------
-- Admin functions (all take the admin key as first argument)
-- ---------------------------------------------------------------------

create or replace function public.admin_check(p_key text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (select 1 from app_secret where id = 1 and admin_key = p_key);
$$;

create or replace function public.admin_upsert_beer(
  p_key text,
  p_id uuid,
  p_name text,
  p_brewery text default null,
  p_style text default null,
  p_abv numeric default null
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
    insert into beers (position, name, brewery, style, abv)
    values (
      coalesce((select max(position) + 1 from beers), 1),
      btrim(p_name),
      nullif(btrim(p_brewery), ''),
      nullif(btrim(p_style), ''),
      p_abv
    )
    returning id into v_id;
  else
    update beers
    set name = btrim(p_name),
        brewery = nullif(btrim(p_brewery), ''),
        style = nullif(btrim(p_style), ''),
        abv = p_abv
    where id = p_id
    returning id into v_id;
  end if;

  return v_id;
end;
$$;

create or replace function public.admin_delete_beer(p_key text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  delete from beers where id = p_id;
  -- Re-number positions 1..n
  with ordered as (
    select id, row_number() over (order by position, created_at) as rn from beers
  )
  update beers b set position = o.rn from ordered o where b.id = o.id;
end;
$$;

create or replace function public.admin_move_beer(p_key text, p_id uuid, p_direction integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pos integer;
  v_other uuid;
  v_other_pos integer;
begin
  perform assert_admin(p_key);
  select position into v_pos from beers where id = p_id;
  if v_pos is null then
    return;
  end if;

  if p_direction < 0 then
    select id, position into v_other, v_other_pos
    from beers where position < v_pos order by position desc limit 1;
  else
    select id, position into v_other, v_other_pos
    from beers where position > v_pos order by position asc limit 1;
  end if;

  if v_other is not null then
    update beers set position = v_other_pos where id = p_id;
    update beers set position = v_pos where id = v_other;
  end if;
end;
$$;

create or replace function public.admin_set_blind(p_key text, p_blind boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  update session set blind = p_blind, updated_at = now() where id = 1;
end;
$$;

create or replace function public.admin_start(p_key text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_first uuid;
begin
  perform assert_admin(p_key);
  select id into v_first from beers order by position limit 1;
  if v_first is null then
    raise exception 'Legg inn minst én øl først' using errcode = 'P0001';
  end if;
  update session
  set status = 'tasting', current_beer_id = v_first, awards_revealed = 0, updated_at = now()
  where id = 1;
end;
$$;

create or replace function public.admin_reveal_beer(p_key text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  update beers set revealed = true
  where id = (select current_beer_id from session where id = 1);
  perform touch_session();
end;
$$;

-- p_step = 1 → next beer (or results after the last one), -1 → previous beer
create or replace function public.admin_step_beer(p_key text, p_step integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_pos integer;
  v_target uuid;
begin
  perform assert_admin(p_key);

  select b.position into v_current_pos
  from session s join beers b on b.id = s.current_beer_id
  where s.id = 1;

  if p_step > 0 then
    -- Leaving a beer always reveals it
    update beers set revealed = true
    where id = (select current_beer_id from session where id = 1);

    select id into v_target from beers
    where position > coalesce(v_current_pos, 0) order by position asc limit 1;

    if v_target is null then
      update session
      set status = 'results', awards_revealed = 0, updated_at = now()
      where id = 1;
      return;
    end if;
  else
    select id into v_target from beers
    where position < coalesce(v_current_pos, 2147483647) order by position desc limit 1;

    if v_target is null then
      return;
    end if;
  end if;

  update session
  set status = 'tasting', current_beer_id = v_target, updated_at = now()
  where id = 1;
end;
$$;

create or replace function public.admin_show_results(p_key text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  update beers set revealed = true where true;
  update session set status = 'results', awards_revealed = 0, updated_at = now() where id = 1;
end;
$$;

create or replace function public.admin_set_awards_revealed(p_key text, p_count integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  update session set awards_revealed = greatest(p_count, 0), updated_at = now() where id = 1;
end;
$$;

create or replace function public.admin_remove_participant(p_key text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  delete from participants where id = p_id;
end;
$$;

-- Back to the lobby. Ratings are always cleared; participants optionally.
create or replace function public.admin_reset(p_key text, p_clear_participants boolean default false)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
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

-- ---------------------------------------------------------------------
-- Function grants: helpers are internal, the rest are callable by guests
-- ---------------------------------------------------------------------

revoke all on function public.assert_admin(text) from public, anon, authenticated;
revoke all on function public.touch_session() from public, anon, authenticated;

grant execute on function
  public.join_session(text),
  public.submit_rating(uuid, uuid, integer, text),
  public.admin_check(text),
  public.admin_upsert_beer(text, uuid, text, text, text, numeric),
  public.admin_delete_beer(text, uuid),
  public.admin_move_beer(text, uuid, integer),
  public.admin_set_blind(text, boolean),
  public.admin_start(text),
  public.admin_reveal_beer(text),
  public.admin_step_beer(text, integer),
  public.admin_show_results(text),
  public.admin_set_awards_revealed(text, integer),
  public.admin_remove_participant(text, uuid),
  public.admin_reset(text, boolean)
to anon, authenticated;
