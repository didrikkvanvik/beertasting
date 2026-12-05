import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { uploadAvatar } from '../lib/avatar'
import { uploadBeerPhoto } from '../lib/beerPhoto'
import { getSupabase } from '../lib/supabase'
import type { BeerInput } from '../lib/types'
import { queryKeys } from './queries'

const callRpc = async <T = void>(fn: string, args: Record<string, unknown>): Promise<T> => {
  const { data, error } = await getSupabase().rpc(fn, args)
  if (error) {
    // PostgREST's answer when a migration hasn't been run yet.
    if (/could not find the function/i.test(error.message)) {
      throw new Error(`Databasen mangler funksjonen ${fn}. Kjør den nyeste filen i supabase/migrations i Supabase SQL Editor.`)
    }
    throw new Error(error.message)
  }
  return data as T
}

/** Creates a mutation that calls an RPC and refreshes the given tables afterwards. */
const useRpcMutation = <TVars, TResult = void>(
  run: (vars: TVars) => Promise<TResult>,
  invalidate: readonly QueryKey[],
  /**
   * Mutations sharing a scope id run one at a time, in tap order. Without it, two quick
   * taps on slow wifi can reach the server out of order and the older value wins.
   */
  scopeId?: string,
) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: run,
    ...(scopeId ? { scope: { id: scopeId } } : {}),
    onSettled: async () => {
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
    },
  })
}

// ---------------------------------------------------------------- guests

export interface JoinVars {
  name: string
  /** Already compressed selfie, optional. */
  photo: Blob | null
}

export const useJoinMutation = () =>
  useRpcMutation(
    async ({ name, photo }: JoinVars) => {
      const avatarPath = photo ? await uploadAvatar(photo) : null
      return callRpc<string>('join_session', { p_name: name, p_avatar_path: avatarPath })
    },
    [queryKeys.participants],
  )

export const useSetAvatarMutation = () =>
  useRpcMutation(
    async ({ participantId, photo }: { participantId: string; photo: Blob }) => {
      const avatarPath = await uploadAvatar(photo)
      await callRpc('set_avatar', { p_participant_id: participantId, p_avatar_path: avatarPath })
    },
    [queryKeys.participants],
  )

/** The message submit_rating (migration 0008) raises for a beer that is already revealed. */
export const RATING_LOCKED_MESSAGE = 'Ølen er avslørt, vurderingen er låst'

export interface SubmitRatingVars {
  participantId: string
  beerId: string
  score: number
  comment: string
  tags: readonly string[]
}

export const useSubmitRatingMutation = () =>
  useRpcMutation(
    ({ participantId, beerId, score, comment, tags }: SubmitRatingVars) =>
      callRpc('submit_rating', {
        p_participant_id: participantId,
        p_beer_id: beerId,
        p_score: score,
        p_comment: comment,
        // Only sent when used, so ratings still work before migration 0004 is run.
        ...(tags.length > 0 ? { p_tags: tags } : {}),
      }),
    // Beers too: a refusal after reveal must flip this phone to the locked view right away.
    [queryKeys.ratings, queryKeys.beers],
    'submit-rating',
  )

export interface SubmitGuessVars {
  participantId: string
  beerId: string
  guessedId: string
}

export const useSubmitGuessMutation = () =>
  useRpcMutation(
    ({ participantId, beerId, guessedId }: SubmitGuessVars) =>
      callRpc('submit_guess', {
        p_participant_id: participantId,
        p_beer_id: beerId,
        p_guessed_id: guessedId,
      }),
    [queryKeys.guesses],
    'submit-guess',
  )

// ---------------------------------------------------------------- admin

const ALL = [queryKeys.session, queryKeys.beers, queryKeys.participants, queryKeys.ratings, queryKeys.guesses] as const

/** Every admin action, bound to the admin key from the URL. */
export const useAdminActions = (adminKey: string) => {
  const key = { p_key: adminKey }

  return {
    upsertBeer: useRpcMutation(async (beer: BeerInput) => {
      // Upload first: if it fails, nothing is saved and the admin can just try again.
      const photoPath = beer.photo ? await uploadBeerPhoto(beer.photo) : null
      const id = await callRpc<string>('admin_upsert_beer', {
        ...key,
        p_id: beer.id ?? null,
        p_name: beer.name,
        p_brewery: beer.brewery ?? null,
        p_style: beer.style ?? null,
        p_abv: beer.abv ?? null,
        // Only sent when filled in, so saving still works before migration 0007 is run.
        ...(beer.description?.trim() ? { p_description: beer.description.trim() } : {}),
      })
      if (beer.photo !== undefined) {
        await callRpc('admin_set_beer_photo', { ...key, p_id: id, p_path: photoPath })
      }
      return id
    }, [queryKeys.beers]),
    deleteBeer: useRpcMutation((id: string) => callRpc('admin_delete_beer', { ...key, p_id: id }), ALL),
    moveBeer: useRpcMutation(
      ({ id, direction }: { id: string; direction: -1 | 1 }) =>
        callRpc('admin_move_beer', { ...key, p_id: id, p_direction: direction }),
      [queryKeys.beers],
    ),
    setBlind: useRpcMutation((blind: boolean) => callRpc('admin_set_blind', { ...key, p_blind: blind }), [
      queryKeys.session,
    ]),
    start: useRpcMutation(() => callRpc('admin_start', key), ALL),
    revealBeer: useRpcMutation(() => callRpc('admin_reveal_beer', key), [queryKeys.beers, queryKeys.session, queryKeys.guesses]),
    stepBeer: useRpcMutation((step: -1 | 1) => callRpc('admin_step_beer', { ...key, p_step: step }), ALL),
    showResults: useRpcMutation(() => callRpc('admin_show_results', key), ALL),
    setAwardsRevealed: useRpcMutation(
      (count: number) => callRpc('admin_set_awards_revealed', { ...key, p_count: count }),
      [queryKeys.session],
    ),
    upsertDecoy: useRpcMutation(
      (decoy: { id?: string; name: string; brewery?: string }) =>
        callRpc<string>('admin_upsert_decoy', {
          ...key,
          p_id: decoy.id ?? null,
          p_name: decoy.name,
          p_brewery: decoy.brewery ?? null,
        }),
      [queryKeys.decoys],
    ),
    deleteDecoy: useRpcMutation((id: string) => callRpc('admin_delete_decoy', { ...key, p_id: id }), [
      queryKeys.decoys,
      queryKeys.guesses,
    ]),
    nudge: useRpcMutation(
      (participantIds: string[]) => callRpc<number>('admin_nudge', { ...key, p_participant_ids: participantIds }),
      [queryKeys.nudges],
    ),
    openRoulette: useRpcMutation(
      (open: boolean) => callRpc('admin_roulette_open', { ...key, p_open: open }),
      [queryKeys.session],
    ),
    spinRoulette: useRpcMutation(() => callRpc<string>('admin_roulette_spin', key), [queryKeys.spins]),
    /** Fix or add a guest's rating, also after reveal (migration 0009). */
    setRating: useRpcMutation(
      ({ participantId, beerId, score, comment, tags }: SubmitRatingVars) =>
        callRpc('admin_set_rating', {
          ...key,
          p_participant_id: participantId,
          p_beer_id: beerId,
          p_score: score,
          p_comment: comment,
          p_tags: tags,
        }),
      [queryKeys.ratings],
      'admin-set-rating',
    ),
    deleteRating: useRpcMutation(
      ({ participantId, beerId }: { participantId: string; beerId: string }) =>
        callRpc('admin_delete_rating', { ...key, p_participant_id: participantId, p_beer_id: beerId }),
      [queryKeys.ratings],
      'admin-set-rating',
    ),
    removeParticipant: useRpcMutation(
      (id: string) => callRpc('admin_remove_participant', { ...key, p_id: id }),
      [queryKeys.participants, queryKeys.ratings, queryKeys.guesses],
    ),
    reset: useRpcMutation(
      (clearParticipants: boolean) =>
        callRpc('admin_reset', { ...key, p_clear_participants: clearParticipants }),
      ALL,
    ),
  }
}

export type AdminActions = ReturnType<typeof useAdminActions>
