import { computeTasteMatches, mostAlikePair } from './buddies'
import { formatScore } from './format'
import { computeGuesserStats, pickBestNose } from './guesses'
import type { Beer, Guess, Participant, Rating } from './types'

const EPSILON = 1e-9

/** Aggregated scores for one beer. */
export interface BeerStats {
  beer: Beer
  count: number
  /** Mean dice score, `null` when nobody rated the beer. */
  average: number | null
  /** Population standard deviation, `null` with fewer than two ratings. */
  stdDev: number | null
}

/** Aggregated behaviour of one participant. */
export interface RaterStats {
  participant: Participant
  count: number
  /** Mean score this person gave, `null` when they rated nothing. */
  average: number | null
  /**
   * Mean absolute distance between this person's score and everyone else's average
   * for the same beer. Lower = more in tune with the group.
   */
  deviation: number | null
}

export type AwardId =
  | 'average-beer'
  | 'average-rater'
  | 'taste-twins'
  | 'kind-rater'
  | 'harsh-rater'
  | 'best-nose'
  | 'divisive-beer'
  | 'worst-beer'
  | 'best-beer'

/** One award ready to show on screen. */
export interface Award {
  id: AwardId
  emoji: string
  title: string
  description: string
  winners: string[]
  /** For awards won by people: the winners, so the UI can show their photos. */
  people?: Participant[]
  detail: string
  /** The headline number shown big on the card. */
  score: number
  /** Short label under the big number, e.g. "snitt". */
  scoreLabel: string
  /** Decimals for the headline number. Defaults to 1; counts use 0. */
  scoreDecimals?: number
  /** For awards won by beers: the winning beers (for brewery and podium). */
  beers?: Beer[]
}

const mean = (values: readonly number[]): number | null =>
  values.length === 0 ? null : values.reduce((sum, value) => sum + value, 0) / values.length

const standardDeviation = (values: readonly number[]): number | null => {
  const avg = mean(values)
  if (avg === null || values.length < 2) return null
  return Math.sqrt(values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length)
}

/** Display name of a beer, including the brewery when known. */
export const beerLabel = (beer: Beer): string => (beer.brewery ? `${beer.name} (${beer.brewery})` : beer.name)

/** Per-beer statistics in serving order. */
export const computeBeerStats = (beers: readonly Beer[], ratings: readonly Rating[]): BeerStats[] =>
  [...beers]
    .sort((a, b) => a.position - b.position)
    .map((beer) => {
      const scores = ratings.filter((rating) => rating.beer_id === beer.id).map((rating) => rating.score)
      return { beer, count: scores.length, average: mean(scores), stdDev: standardDeviation(scores) }
    })

/** Per-participant statistics in join order. */
export const computeRaterStats = (participants: readonly Participant[], ratings: readonly Rating[]): RaterStats[] =>
  participants.map((participant) => {
    const own = ratings.filter((rating) => rating.participant_id === participant.id)

    const distances = own.flatMap((rating) => {
      const othersAverage = mean(
        ratings
          .filter((other) => other.beer_id === rating.beer_id && other.participant_id !== participant.id)
          .map((other) => other.score),
      )
      return othersAverage === null ? [] : [Math.abs(rating.score - othersAverage)]
    })

    return {
      participant,
      count: own.length,
      average: mean(own.map((rating) => rating.score)),
      deviation: mean(distances),
    }
  })

/**
 * Picks every item that shares the extreme value (ties are celebrated, not broken).
 * Items whose value is `null` are ignored.
 */
const pickExtreme = <T>(
  items: readonly T[],
  getValue: (item: T) => number | null,
  direction: 'min' | 'max',
): { items: T[]; value: number } | null => {
  const scored = items.flatMap((item) => {
    const value = getValue(item)
    return value === null ? [] : [{ item, value }]
  })
  if (scored.length === 0) return null

  const target = direction === 'max'
    ? Math.max(...scored.map((entry) => entry.value))
    : Math.min(...scored.map((entry) => entry.value))

  return {
    items: scored.filter((entry) => Math.abs(entry.value - target) < EPSILON).map((entry) => entry.item),
    value: target,
  }
}

/**
 * Builds the list of awards in reveal order: the light-hearted ones first and the
 * evening's best beer last. Awards without enough data are left out.
 */
export const computeAwards = (
  beers: readonly Beer[],
  participants: readonly Participant[],
  ratings: readonly Rating[],
  guesses: readonly Guess[] = [],
): Award[] => {
  const beerStats = computeBeerStats(beers, ratings)
  const raterStats = computeRaterStats(participants, ratings)
  const overallAverage = mean(ratings.map((rating) => rating.score))
  const beerNames = (stats: BeerStats[]) => stats.map((stat) => beerLabel(stat.beer))
  const raterNames = (stats: RaterStats[]) => stats.map((stat) => stat.participant.name)
  const raterPeople = (stats: RaterStats[]) => stats.map((stat) => stat.participant)

  const awards: Award[] = []

  const averageBeer =
    overallAverage === null
      ? null
      : pickExtreme(beerStats, (stat) => (stat.average === null ? null : Math.abs(stat.average - overallAverage)), 'min')
  if (averageBeer && overallAverage !== null) {
    awards.push({
      id: 'average-beer',
      emoji: '🎯',
      title: 'Midt på treet',
      description: 'Ølen som havnet nærmest kveldens totalsnitt',
      winners: beerNames(averageBeer.items),
      detail: `Totalsnitt ${formatScore(overallAverage)}`,
      score: averageBeer.items[0]?.average ?? 0,
      scoreLabel: 'snitt',
      beers: averageBeer.items.map((stat) => stat.beer),
    })
  }

  const averageRater = pickExtreme(raterStats, (stat) => stat.deviation, 'min')
  if (averageRater) {
    awards.push({
      id: 'average-rater',
      emoji: '🤝',
      title: 'Mest enig med gjengen',
      description: 'Terningkastene lå nærmest resten av bordet',
      winners: raterNames(averageRater.items),
      people: raterPeople(averageRater.items),
      detail: 'øyne fra gjengen',
      score: averageRater.value,
      scoreLabel: 'avvik',
    })
  }

  const twins = mostAlikePair(computeTasteMatches(participants, ratings, beers.length))
  if (twins && participants.length >= 3) {
    awards.push({
      id: 'taste-twins',
      emoji: '👯',
      title: 'Kveldens smakstvillinger',
      description: 'De to som ga mest like terningkast',
      winners: [twins.a.name, twins.b.name],
      people: [twins.a, twins.b],
      detail: `Helt like på ${twins.identical} av ${twins.shared} øl`,
      score: twins.percent,
      scoreLabel: '% match',
      scoreDecimals: 0,
    })
  }

  const kindRater = pickExtreme(raterStats, (stat) => stat.average, 'max')
  if (kindRater) {
    awards.push({
      id: 'kind-rater',
      emoji: '😇',
      title: 'Snilleste dommer',
      description: 'Delte ut de høyeste terningkastene',
      winners: raterNames(kindRater.items),
      people: raterPeople(kindRater.items),
      detail: `Snitt ${formatScore(kindRater.value)}`,
      score: kindRater.value,
      scoreLabel: 'snitt',
    })
  }

  const harshRater = pickExtreme(raterStats, (stat) => stat.average, 'min')
  if (harshRater) {
    awards.push({
      id: 'harsh-rater',
      emoji: '😈',
      title: 'Strengeste dommer',
      description: 'Ingen gratis øyne her i gården',
      winners: raterNames(harshRater.items),
      people: raterPeople(harshRater.items),
      detail: `Snitt ${formatScore(harshRater.value)}`,
      score: harshRater.value,
      scoreLabel: 'snitt',
    })
  }

  const bestNose = pickBestNose(computeGuesserStats(beers, participants, guesses))
  const bestNoseScore = bestNose?.[0]?.correct
  if (bestNose && bestNoseScore !== undefined) {
    awards.push({
      id: 'best-nose',
      emoji: '👃',
      title: 'Beste nese',
      description: 'Flest riktige gjetninger i blindsmakingen',
      winners: bestNose.map((stat) => stat.participant.name),
      people: bestNose.map((stat) => stat.participant),
      detail: `${bestNoseScore} av ${beers.length} riktig`,
      score: bestNoseScore,
      scoreLabel: `av ${beers.length} riktig`,
      scoreDecimals: 0,
    })
  }

  const divisiveBeer = pickExtreme(beerStats, (stat) => stat.stdDev, 'max')
  if (divisiveBeer && divisiveBeer.value > 0) {
    awards.push({
      id: 'divisive-beer',
      emoji: '⚡',
      title: 'Mest splittende øl',
      description: 'Elsket av noen, hatet av andre',
      winners: beerNames(divisiveBeer.items),
      detail: `Standardavvik ${formatScore(divisiveBeer.value)}`,
      score: divisiveBeer.value,
      scoreLabel: 'std.avvik',
      beers: divisiveBeer.items.map((stat) => stat.beer),
    })
  }

  const worstBeer = pickExtreme(beerStats, (stat) => stat.average, 'min')
  if (worstBeer) {
    awards.push({
      id: 'worst-beer',
      emoji: '🪨',
      title: 'Kveldens kullsekk',
      description: 'Lavest snitt. Bedre lykke neste jul',
      winners: beerNames(worstBeer.items),
      detail: `Snitt ${formatScore(worstBeer.value)}`,
      score: worstBeer.value,
      scoreLabel: 'snitt',
      beers: worstBeer.items.map((stat) => stat.beer),
    })
  }

  const bestBeer = pickExtreme(beerStats, (stat) => stat.average, 'max')
  if (bestBeer) {
    awards.push({
      id: 'best-beer',
      emoji: '🏆',
      title: 'Kveldens juleøl',
      description: 'Høyest snitt av alle',
      winners: beerNames(bestBeer.items),
      detail: `Snitt ${formatScore(bestBeer.value)}`,
      score: bestBeer.value,
      scoreLabel: 'snitt',
      beers: bestBeer.items.map((stat) => stat.beer),
    })
  }

  return awards
}
