import { ratingTags, tagLabel } from './tags'
import type { Participant, Rating } from './types'

/** Biggest possible gap between two dice scores (1 vs 6). */
const MAX_GAP = 5

/** Fewest beers two people must both have rated before we compare them. */
export const MIN_SHARED_BEERS = 3

/** How alike two guests rated the beers they both tasted. */
export interface TasteMatch {
  a: Participant
  b: Participant
  /** Beers both rated. */
  shared: number
  /** Beers where both gave exactly the same score. */
  identical: number
  /** 0–100: 100 = identical scores on every shared beer, 0 = always 1 vs 6. */
  percent: number
  /** Tag labels both picked for the same beer, most frequent first. */
  sharedTags: string[]
}

/** A guest's closest and most opposite taste match. */
export interface Buddies {
  buddy: TasteMatch
  /** Left out when there's only one other person to compare with. */
  nemesis: TasteMatch | null
}

const byParticipant = (ratings: readonly Rating[]): Map<string, Map<string, Rating>> => {
  const result = new Map<string, Map<string, Rating>>()
  for (const rating of ratings) {
    const own = result.get(rating.participant_id) ?? new Map<string, Rating>()
    own.set(rating.beer_id, rating)
    result.set(rating.participant_id, own)
  }
  return result
}

const compare = (
  a: Participant,
  b: Participant,
  ratingsOfA: ReadonlyMap<string, Rating>,
  ratingsOfB: ReadonlyMap<string, Rating>,
  minShared: number,
): TasteMatch | null => {
  let shared = 0
  let identical = 0
  let gapSum = 0
  const tagCounts = new Map<string, number>()

  for (const [beerId, ratingA] of ratingsOfA) {
    const ratingB = ratingsOfB.get(beerId)
    if (!ratingB) continue
    shared += 1
    const gap = Math.abs(ratingA.score - ratingB.score)
    gapSum += gap
    if (gap === 0) identical += 1
    const tagsOfB = new Set(ratingTags(ratingB))
    for (const tag of ratingTags(ratingA)) {
      if (tagsOfB.has(tag)) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
    }
  }

  if (shared < minShared) return null
  const sharedTags = [...tagCounts.entries()].sort((x, y) => y[1] - x[1]).map(([tag]) => tagLabel(tag))
  return { a, b, shared, identical, percent: Math.round(100 * (1 - gapSum / shared / MAX_GAP)), sharedTags }
}

/**
 * Compares every pair of guests on the beers both rated. Pairs with fewer than
 * `MIN_SHARED_BEERS` in common (or every beer, if the evening had fewer) are left out.
 */
export const computeTasteMatches = (
  participants: readonly Participant[],
  ratings: readonly Rating[],
  beerCount: number,
): TasteMatch[] => {
  const minShared = Math.max(1, Math.min(MIN_SHARED_BEERS, beerCount))
  const ratingsBy = byParticipant(ratings)
  const empty = new Map<string, Rating>()
  const matches: TasteMatch[] = []

  participants.forEach((a, index) => {
    for (const b of participants.slice(index + 1)) {
      const match = compare(a, b, ratingsBy.get(a.id) ?? empty, ratingsBy.get(b.id) ?? empty, minShared)
      if (match) matches.push(match)
    }
  })
  return matches
}

/** Highest match first; ties go to more shared beers, then to more identical scores. */
const closerFirst = (x: TasteMatch, y: TasteMatch) =>
  y.percent - x.percent || y.shared - x.shared || y.identical - x.identical

/** The evening's most alike pair, or `null` when nobody can be compared. */
export const mostAlikePair = (matches: readonly TasteMatch[]): TasteMatch | null =>
  [...matches].sort(closerFirst)[0] ?? null

/**
 * One guest's taste buddy (most alike) and taste nemesis (least alike). Each match is
 * turned so that `a` is the guest and `b` the other person.
 */
export const findBuddies = (participantId: string, matches: readonly TasteMatch[]): Buddies | null => {
  const mine = matches
    .filter((match) => match.a.id === participantId || match.b.id === participantId)
    .map((match) => (match.a.id === participantId ? match : { ...match, a: match.b, b: match.a }))
    .sort(closerFirst)

  const buddy = mine[0]
  if (!buddy) return null
  const nemesis = mine.length > 1 ? (mine[mine.length - 1] ?? null) : null
  return { buddy, nemesis }
}

/** A light-hearted one-liner for a buddy match. */
export const buddyLine = (percent: number): string => {
  if (percent >= 92) return 'Samme gane. Kjøp juleølet sammen neste år.'
  if (percent >= 80) return 'Dere er nesten smakstvillinger.'
  if (percent >= 65) return 'Dere er stort sett enige om hva som smaker.'
  return 'Ikke helt likt, men nærmest av alle i gjengen.'
}

/** A light-hearted one-liner for a nemesis match. */
export const nemesisLine = (percent: number): string => {
  if (percent < 50) return 'Del aldri kjøleskap med denne personen.'
  if (percent < 70) return 'Dere ser ikke helt likt på juleøl.'
  return 'Selv motpolen din var ganske enig med deg.'
}
