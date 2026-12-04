import type { FunFact } from './stats'
import type { Beer, Guess, Participant } from './types'

/** A guess is right when the guessed beer is the one in the glass. */
export const isCorrectGuess = (guess: Pick<Guess, 'beer_id' | 'guessed_id'>): boolean =>
  guess.beer_id === guess.guessed_id

/** How the table did on one beer. */
export interface BeerGuessSummary {
  total: number
  correct: number
}

/** Counts guesses and correct guesses for one beer. */
export const summarizeBeerGuesses = (beerId: string, guesses: readonly Guess[]): BeerGuessSummary => {
  const forBeer = guesses.filter((guess) => guess.beer_id === beerId)
  return { total: forBeer.length, correct: forBeer.filter(isCorrectGuess).length }
}

/** One guest's guessing record. */
export interface GuesserStats {
  participant: Participant
  guessed: number
  correct: number
  /** Serving position of the first beer they got right, `null` if none. Used to break ties. */
  firstCorrectPosition: number | null
}

/** Guessing record per participant, in join order. */
export const computeGuesserStats = (
  beers: readonly Beer[],
  participants: readonly Participant[],
  guesses: readonly Guess[],
): GuesserStats[] => {
  const positionOf = new Map(beers.map((beer) => [beer.id, beer.position]))

  return participants.map((participant) => {
    const own = guesses.filter((guess) => guess.participant_id === participant.id)
    const correctPositions = own
      .filter(isCorrectGuess)
      .map((guess) => positionOf.get(guess.beer_id))
      .filter((position): position is number => position !== undefined)

    return {
      participant,
      guessed: own.length,
      correct: correctPositions.length,
      firstCorrectPosition: correctPositions.length ? Math.min(...correctPositions) : null,
    }
  })
}

/**
 * The best nose: most correct guesses, ties broken by who got one right earliest
 * in the evening. Guests still tied after that share the award. `null` when
 * nobody guessed right.
 */
export const pickBestNose = (stats: readonly GuesserStats[]): GuesserStats[] | null => {
  const best = Math.max(0, ...stats.map((stat) => stat.correct))
  if (best === 0) return null

  const top = stats.filter((stat) => stat.correct === best)
  const earliest = Math.min(...top.map((stat) => stat.firstCorrectPosition ?? Infinity))
  return top.filter((stat) => stat.firstCorrectPosition === earliest)
}

/** "Did you know" lines about the guessing game, empty when nobody guessed. */
export const computeGuessFacts = (beers: readonly Beer[], guesses: readonly Guess[]): FunFact[] => {
  if (guesses.length === 0) return []

  const correct = guesses.filter(isCorrectGuess).length
  const facts: FunFact[] = [
    {
      id: 'guesses',
      emoji: '👃',
      label: 'Riktige gjetninger',
      value: `${correct} av ${guesses.length}`,
      detail: `${Math.round((correct / guesses.length) * 100)} % treff rundt bordet`,
    },
  ]

  const perBeer = beers
    .map((beer) => ({ beer, ...summarizeBeerGuesses(beer.id, guesses) }))
    .filter((entry) => entry.total > 0)
    .map((entry) => ({ ...entry, share: entry.correct / entry.total }))
  if (perBeer.length < 2) return facts

  const easiest = Math.max(...perBeer.map((entry) => entry.share))
  const hardest = Math.min(...perBeer.map((entry) => entry.share))
  if (easiest === hardest) return facts

  const label = (share: number) => perBeer.filter((entry) => entry.share === share)
  const describe = (entries: typeof perBeer) => entries.map((entry) => entry.beer.name).join(' og ')
  const first = (entries: typeof perBeer) => entries[0] as (typeof perBeer)[number]

  const easy = label(easiest)
  const hard = label(hardest)
  facts.push(
    {
      id: 'easiest-guess',
      emoji: '🔍',
      label: 'Lettest å kjenne igjen',
      value: describe(easy),
      detail: `${first(easy).correct} av ${first(easy).total} gjettet riktig`,
    },
    {
      id: 'hardest-guess',
      emoji: '🥸',
      label: 'Best forkledd',
      value: describe(hard),
      detail: `${first(hard).correct} av ${first(hard).total} gjettet riktig`,
    },
  )
  return facts
}
