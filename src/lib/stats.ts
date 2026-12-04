import { topTags } from './tags'
import { computeBeerStats, type BeerStats } from './awards'
import type { Beer, Participant, Rating } from './types'

const mean = (values: readonly number[]): number | null =>
  values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length

/** Per-beer average plus lowest and highest score, sorted best first. */
export interface BeerSpread extends BeerStats {
  min: number | null
  max: number | null
}

export const computeBeerSpread = (beers: readonly Beer[], ratings: readonly Rating[]): BeerSpread[] =>
  computeBeerStats(beers, ratings)
    .map((stat) => {
      const scores = ratings.filter((rating) => rating.beer_id === stat.beer.id).map((rating) => rating.score)
      return {
        ...stat,
        min: scores.length ? Math.min(...scores) : null,
        max: scores.length ? Math.max(...scores) : null,
      }
    })
    .filter((stat) => stat.average !== null)
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0))

/** How many times each dice face (1–6) was thrown. Index 0 = face 1. */
export const computeDistribution = (ratings: readonly Rating[]): number[] =>
  [1, 2, 3, 4, 5, 6].map((face) => ratings.filter((rating) => rating.score === face).length)

/**
 * How much harsher or kinder each judge was than the group: the mean of
 * (own score − that beer's average). Negative = strict, positive = generous.
 */
export interface JudgeDelta {
  participant: Participant
  delta: number
  count: number
}

export const computeJudgeDeltas = (
  participants: readonly Participant[],
  beers: readonly Beer[],
  ratings: readonly Rating[],
): JudgeDelta[] => {
  const beerAverage = new Map(
    computeBeerStats(beers, ratings).flatMap((stat) => (stat.average === null ? [] : [[stat.beer.id, stat.average]])),
  )

  return participants
    .flatMap((participant) => {
      const own = ratings.filter((rating) => rating.participant_id === participant.id)
      const delta = mean(own.map((rating) => rating.score - (beerAverage.get(rating.beer_id) ?? rating.score)))
      return delta === null ? [] : [{ participant, delta, count: own.length }]
    })
    .sort((a, b) => a.delta - b.delta)
}

/** One point per beer that has both an ABV and at least one rating. */
export interface AbvPoint {
  beer: Beer
  abv: number
  average: number
}

export const computeAbvPoints = (beers: readonly Beer[], ratings: readonly Rating[]): AbvPoint[] =>
  computeBeerStats(beers, ratings).flatMap((stat) =>
    stat.beer.abv !== null && stat.average !== null ? [{ beer: stat.beer, abv: stat.beer.abv, average: stat.average }] : [],
  )

/** Pearson correlation, `null` when undefined (fewer than 3 points or no variance). */
export const correlation = (points: readonly { x: number; y: number }[]): number | null => {
  if (points.length < 3) return null
  const mx = mean(points.map((point) => point.x)) ?? 0
  const my = mean(points.map((point) => point.y)) ?? 0
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (const { x, y } of points) {
    sxy += (x - mx) * (y - my)
    sxx += (x - mx) ** 2
    syy += (y - my) ** 2
  }
  if (sxx === 0 || syy === 0) return null
  return sxy / Math.sqrt(sxx * syy)
}

/** A short "did you know" line for the stats page. */
export interface FunFact {
  id: string
  emoji: string
  label: string
  value: string
  detail: string
}

const topBy = <T>(items: readonly T[], getValue: (item: T) => number): { items: T[]; value: number } | null => {
  if (items.length === 0) return null
  const value = Math.max(...items.map(getValue))
  if (value <= 0) return null
  return { items: items.filter((item) => getValue(item) === value), value }
}

const names = (people: readonly Participant[]) => people.map((person) => person.name).join(' og ')

export const computeFunFacts = (participants: readonly Participant[], ratings: readonly Rating[]): FunFact[] => {
  const facts: FunFact[] = []
  const count = (participant: Participant, predicate: (rating: Rating) => boolean) =>
    ratings.filter((rating) => rating.participant_id === participant.id && predicate(rating)).length

  facts.push({
    id: 'total',
    emoji: '🎲',
    label: 'Terningkast totalt',
    value: String(ratings.length),
    detail: `${ratings.filter((rating) => rating.comment).length} med kommentar`,
  })

  const sixes = topBy(participants, (person) => count(person, (rating) => rating.score === 6))
  if (sixes) {
    facts.push({ id: 'sixes', emoji: '⚅', label: 'Flest seksere', value: names(sixes.items), detail: `${sixes.value} stk` })
  }

  const ones = topBy(participants, (person) => count(person, (rating) => rating.score === 1))
  if (ones) {
    facts.push({ id: 'ones', emoji: '⚀', label: 'Flest enere', value: names(ones.items), detail: `${ones.value} stk` })
  }

  const chatty = topBy(participants, (person) =>
    ratings
      .filter((rating) => rating.participant_id === person.id)
      .reduce((sum, rating) => sum + (rating.comment?.length ?? 0), 0),
  )
  if (chatty) {
    facts.push({
      id: 'chatty',
      emoji: '✍️',
      label: 'Mest skrivelysten',
      value: names(chatty.items),
      detail: `${chatty.value} tegn med smaksnotater`,
    })
  }

  const [favourite] = topTags(ratings, 1)
  if (favourite) {
    facts.push({
      id: 'favourite-tag',
      emoji: '👅',
      label: 'Kveldens smak',
      value: favourite.label,
      detail: `valgt ${favourite.count} ganger`,
    })
  }

  return facts
}
