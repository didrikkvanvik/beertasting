import type { Beer, Participant, Rating, Session } from './types'

/** One guest's line under a beer: their rating, or `null` if they haven't rated it. */
export interface OverviewRow {
  participant: Participant
  rating: Rating | null
}

/** Everything the admin overview shows for one beer. */
export interface BeerOverview {
  beer: Beer
  /** Average dice score, or `null` without ratings. */
  average: number | null
  ratedCount: number
  rows: OverviewRow[]
}

/**
 * Beers that have come up so far: in the lobby none, during tasting up to and
 * including the current one, in results all. A beer with ratings is always
 * included, so nothing the guests wrote is hidden.
 */
const isReached = (beer: Beer, session: Pick<Session, 'status' | 'current_beer_id'>, beers: readonly Beer[]): boolean => {
  if (session.status === 'results') return true
  if (session.status === 'lobby') return false
  const current = beers.find((candidate) => candidate.id === session.current_beer_id)
  return current ? beer.position <= current.position : false
}

/**
 * Builds the admin's ratings overview: one entry per beer reached so far, in
 * tasting order, each with every guest (rated first, best score first, then
 * those still missing). Pass `participantId` to show a single guest.
 */
export const buildRatingsOverview = (
  beers: readonly Beer[],
  participants: readonly Participant[],
  ratings: readonly Rating[],
  session: Pick<Session, 'status' | 'current_beer_id'>,
  participantId: string | null = null,
): BeerOverview[] => {
  const byKey = new Map(ratings.map((rating) => [`${rating.participant_id}:${rating.beer_id}`, rating]))
  const people = participantId ? participants.filter((participant) => participant.id === participantId) : participants
  const order = new Map(participants.map((participant, index) => [participant.id, index]))

  return [...beers]
    .sort((a, b) => a.position - b.position)
    .filter((beer) => isReached(beer, session, beers) || ratings.some((rating) => rating.beer_id === beer.id))
    .map((beer) => {
      const beerRatings = ratings.filter((rating) => rating.beer_id === beer.id)
      const rows = people
        .map((participant) => ({ participant, rating: byKey.get(`${participant.id}:${beer.id}`) ?? null }))
        .sort(
          (a, b) =>
            (b.rating?.score ?? 0) - (a.rating?.score ?? 0) ||
            (order.get(a.participant.id) ?? 0) - (order.get(b.participant.id) ?? 0),
        )
      const average =
        beerRatings.length === 0 ? null : beerRatings.reduce((sum, rating) => sum + rating.score, 0) / beerRatings.length
      return { beer, average, ratedCount: beerRatings.length, rows }
    })
}
