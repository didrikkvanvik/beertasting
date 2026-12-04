-- Drops everything created by migrations/0001_init.sql so you can run it again.
-- ⚠️ Deletes all beers, participants and ratings.
drop table if exists public.roulette_spins, public.nudges, public.guesses, public.decoys, public.ratings, public.participants, public.session, public.beers, public.app_secret cascade;
drop function if exists
  public.assert_admin(text),
  public.touch_session(),
  public.join_session(text),
  public.join_session(text, text),
  public.set_avatar(uuid, text),
  public.submit_rating(uuid, uuid, integer, text),
  public.submit_rating(uuid, uuid, integer, text, text[]),
  public.submit_guess(uuid, uuid, uuid),
  public.admin_upsert_decoy(text, uuid, text, text),
  public.admin_delete_decoy(text, uuid),
  public.admin_nudge(text, uuid[]),
  public.admin_roulette_open(text, boolean),
  public.admin_roulette_spin(text),
  public.close_roulette_on_step(),
  public.admin_check(text),
  public.admin_upsert_beer(text, uuid, text, text, text, numeric),
  public.admin_upsert_beer(text, uuid, text, text, text, numeric, text),
  public.admin_set_beer_photo(text, uuid, text),
  public.admin_delete_beer(text, uuid),
  public.admin_move_beer(text, uuid, integer),
  public.admin_set_blind(text, boolean),
  public.admin_start(text),
  public.admin_reveal_beer(text),
  public.admin_step_beer(text, integer),
  public.admin_show_results(text),
  public.admin_set_awards_revealed(text, integer),
  public.admin_remove_participant(text, uuid),
  public.admin_reset(text, boolean);
-- Uploaded selfies and beer photos live in Storage → avatars and beer-photos; empty the buckets there if you want them gone.
