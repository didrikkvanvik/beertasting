-- =====================================================================
-- Shot-rulett: between beers the admin opens a wheel with every guest on
-- it, spins, and whoever it lands on takes a shot.
--
-- * session.roulette_opened_at: set while the wheel is showing on every
--   phone, null when it's closed.
-- * roulette_spins: one row per spin. The winner is picked here, in the
--   database, and the guest order on the wheel is stored with it, so every
--   phone animates the same spin and lands on the same face.
--
-- Run once in Supabase → SQL Editor after 0001–0005.
-- =====================================================================

alter table public.session add column if not exists roulette_opened_at timestamptz;

create table if not exists public.roulette_spins (
  id               uuid primary key default gen_random_uuid(),
  winner_id        uuid not null references public.participants (id) on delete cascade,
  -- Guests on the wheel, in wheel order, at the moment of the spin.
  participant_ids  uuid[] not null,
  beer_id          uuid references public.beers (id) on delete set null,
  spun_at          timestamptz not null default now()
);

create index if not exists roulette_spins_spun_at_idx on public.roulette_spins (spun_at desc);

alter table public.roulette_spins enable row level security;

drop policy if exists "read roulette spins" on public.roulette_spins;
create policy "read roulette spins" on public.roulette_spins for select to anon, authenticated using (true);

grant select on public.roulette_spins to anon, authenticated;
revoke insert, update, delete on public.roulette_spins from anon, authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'roulette_spins'
  ) then
    alter publication supabase_realtime add table public.roulette_spins;
  end if;
end $$;

-- The wheel closes by itself when the admin moves to another beer or to the awards.
create or replace function public.close_roulette_on_step()
returns trigger
language plpgsql
as $$
begin
  if new.current_beer_id is distinct from old.current_beer_id or new.status is distinct from old.status then
    new.roulette_opened_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists session_close_roulette on public.session;
create trigger session_close_roulette
  before update on public.session
  for each row execute function public.close_roulette_on_step();

-- Show (true) or hide (false) the wheel on every phone.
create or replace function public.admin_roulette_open(p_key text, p_open boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  update session
  set roulette_opened_at = case when p_open then now() else null end, updated_at = now()
  where id = 1 and (not p_open or status = 'tasting');
  if p_open and not found then
    raise exception 'Ruletten kan bare åpnes under smakingen' using errcode = 'P0001';
  end if;
end;
$$;

-- Spin: picks a random guest and records the spin. Returns the winner's id.
create or replace function public.admin_roulette_spin(p_key text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session session%rowtype;
  v_ids uuid[];
  v_winner uuid;
begin
  perform assert_admin(p_key);
  select * into v_session from session where id = 1;
  if v_session.roulette_opened_at is null then
    raise exception 'Åpne ruletten først' using errcode = 'P0001';
  end if;

  select array_agg(id order by created_at, id) into v_ids from participants;
  if v_ids is null or cardinality(v_ids) < 2 then
    raise exception 'Ruletten trenger minst to deltakere' using errcode = 'P0001';
  end if;

  v_winner := v_ids[1 + floor(random() * cardinality(v_ids))::int];
  insert into roulette_spins (winner_id, participant_ids, beer_id)
  values (v_winner, v_ids, v_session.current_beer_id);
  return v_winner;
end;
$$;

-- Resetting the evening clears spins too.
create or replace function public.admin_reset(p_key text, p_clear_participants boolean default false)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin(p_key);
  delete from roulette_spins where true;
  delete from nudges where true;
  delete from guesses where true;
  delete from ratings where true;
  if p_clear_participants then
    delete from participants where true;
  end if;
  update beers set revealed = false where true;
  update session
  set status = 'lobby', current_beer_id = null, awards_revealed = 0, roulette_opened_at = null, updated_at = now()
  where id = 1;
end;
$$;

grant execute on function public.admin_roulette_open(text, boolean) to anon, authenticated;
grant execute on function public.admin_roulette_spin(text) to anon, authenticated;
