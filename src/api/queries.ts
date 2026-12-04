import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { getSupabase } from '../lib/supabase'
import type { Beer, Decoy, Guess, Nudge, Participant, Rating, RouletteSpin, Session } from '../lib/types'

/** Query keys, one per table, so realtime events can invalidate precisely. */
export const queryKeys = {
  session: ['session'] as const,
  beers: ['beers'] as const,
  participants: ['participants'] as const,
  ratings: ['ratings'] as const,
  guesses: ['guesses'] as const,
  decoys: ['decoys'] as const,
  nudges: ['nudges'] as const,
  spins: ['roulette_spins'] as const,
  admin: (key: string) => ['admin', key] as const,
}

/**
 * Polling is a safety net for flaky party wifi: realtime does the heavy lifting,
 * but a phone that missed an event catches up within a few seconds.
 */
const POLL_MS = 5000

const throwOnError = <T>({ data, error }: { data: T | null; error: { message: string } | null }): T => {
  if (error) throw new Error(error.message)
  if (data === null) throw new Error('Tomt svar fra databasen')
  return data
}

export const useSessionQuery = () =>
  useQuery({
    queryKey: queryKeys.session,
    queryFn: async () =>
      throwOnError<Session>(await getSupabase().from('session').select('*').eq('id', 1).single()),
    refetchInterval: POLL_MS,
  })

export const useBeersQuery = () =>
  useQuery({
    queryKey: queryKeys.beers,
    queryFn: async () =>
      throwOnError<Beer[]>(await getSupabase().from('beers').select('*').order('position')),
    refetchInterval: POLL_MS,
  })

export const useParticipantsQuery = () =>
  useQuery({
    queryKey: queryKeys.participants,
    queryFn: async () =>
      throwOnError<Participant[]>(await getSupabase().from('participants').select('*').order('created_at')),
    refetchInterval: POLL_MS,
  })

export const useRatingsQuery = () =>
  useQuery({
    queryKey: queryKeys.ratings,
    queryFn: async () => throwOnError<Rating[]>(await getSupabase().from('ratings').select('*')),
    refetchInterval: POLL_MS,
  })

/**
 * Reads a "Gjett ølen" table. Falls back to an empty list when the table is
 * missing (its migration not run yet), so the rest of the evening still works.
 */
const selectOptional = async <T>(table: 'guesses' | 'decoys' | 'nudges' | 'roulette_spins'): Promise<T[]> => {
  const { data, error } = await getSupabase().from(table).select('*')
  if (error) {
    console.warn(`Fant ikke tabellen ${table} (er migreringene kjørt?)`, error.message)
    return []
  }
  return (data ?? []) as T[]
}

export const useGuessesQuery = () =>
  useQuery({ queryKey: queryKeys.guesses, queryFn: () => selectOptional<Guess>('guesses'), refetchInterval: POLL_MS })

export const useNudgesQuery = () =>
  useQuery({ queryKey: queryKeys.nudges, queryFn: () => selectOptional<Nudge>('nudges'), refetchInterval: POLL_MS })

export const useSpinsQuery = () =>
  useQuery({
    queryKey: queryKeys.spins,
    queryFn: () => selectOptional<RouletteSpin>('roulette_spins'),
    refetchInterval: POLL_MS,
  })

export const useDecoysQuery = () =>
  useQuery({ queryKey: queryKeys.decoys, queryFn: () => selectOptional<Decoy>('decoys'), refetchInterval: POLL_MS })

/** Verifies the `?admin=` key against the database. */
export const useAdminCheckQuery = (adminKey: string) =>
  useQuery({
    queryKey: queryKeys.admin(adminKey),
    queryFn: async () =>
      throwOnError<boolean>(await getSupabase().rpc('admin_check', { p_key: adminKey })),
    staleTime: Infinity,
    retry: 1,
  })

const TABLE_KEYS = {
  session: queryKeys.session,
  beers: queryKeys.beers,
  participants: queryKeys.participants,
  ratings: queryKeys.ratings,
  guesses: queryKeys.guesses,
  decoys: queryKeys.decoys,
  nudges: queryKeys.nudges,
  roulette_spins: queryKeys.spins,
} as const

/** Subscribes to Supabase realtime and refetches whichever table changed. */
export const useRealtimeSync = (): void => {
  const queryClient = useQueryClient()

  useEffect(() => {
    const supabase = getSupabase()
    const channel = supabase.channel('juleol-changes')

    for (const [table, key] of Object.entries(TABLE_KEYS)) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        void queryClient.invalidateQueries({ queryKey: key })
      })
    }

    channel.subscribe((status) => {
      // After a reconnect we may have missed events: refresh everything once.
      if (status === 'SUBSCRIBED') void queryClient.invalidateQueries()
    })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [queryClient])
}

/** All shared data in one go, plus a combined loading/error state. */
export const useTastingData = () => {
  const session = useSessionQuery()
  const beers = useBeersQuery()
  const participants = useParticipantsQuery()
  const ratings = useRatingsQuery()
  const guesses = useGuessesQuery()
  const decoys = useDecoysQuery()
  const nudges = useNudgesQuery()
  const spins = useSpinsQuery()

  const queries = [session, beers, participants, ratings]
  const error = queries.find((query) => query.error)?.error ?? null

  if (session.data && beers.data && participants.data && ratings.data && guesses.data && decoys.data && nudges.data && spins.data) {
    return {
      status: 'ready' as const,
      session: session.data,
      beers: beers.data,
      participants: participants.data,
      ratings: ratings.data,
      guesses: guesses.data,
      decoys: decoys.data,
      nudges: nudges.data,
      spins: spins.data,
    }
  }

  return error ? { status: 'error' as const, error } : { status: 'loading' as const }
}

export type TastingData = Extract<ReturnType<typeof useTastingData>, { status: 'ready' }>
