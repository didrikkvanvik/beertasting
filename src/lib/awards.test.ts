import { describe, expect, it } from 'vitest'
import { computeAwards, computeBeerStats, computeRaterStats } from './awards'
import type { Beer, Participant, Rating } from './types'

const beer = (id: string, position: number, name: string): Beer => ({
  id,
  position,
  name,
  brewery: null,
  style: null,
  abv: null,
  revealed: true,
  created_at: '',
})

const person = (id: string, name: string): Participant => ({ id, name, avatar_path: null, created_at: '' })

const rating = (participant_id: string, beer_id: string, score: number): Rating => ({
  participant_id,
  beer_id,
  score,
  comment: null,
  created_at: '',
  updated_at: '',
})

const beers = [beer('a', 1, 'Aass'), beer('b', 2, 'Borg'), beer('c', 3, 'Cervisia')]
const people = [person('kari', 'Kari'), person('ola', 'Ola'), person('per', 'Per')]

// a: 6,6,6 (avg 6) · b: 1,6,2 (avg 3, very divisive) · c: 4,4,3 (avg 3.67)
const ratings = [
  rating('kari', 'a', 6), rating('ola', 'a', 6), rating('per', 'a', 6),
  rating('kari', 'b', 1), rating('ola', 'b', 6), rating('per', 'b', 2),
  rating('kari', 'c', 4), rating('ola', 'c', 4), rating('per', 'c', 3),
]

const byId = (id: string) => computeAwards(beers, people, ratings).find((award) => award.id === id)

describe('computeBeerStats', () => {
  it('computes average and standard deviation per beer in serving order', () => {
    const stats = computeBeerStats([...beers].reverse(), ratings)
    expect(stats.map((stat) => stat.beer.id)).toEqual(['a', 'b', 'c'])
    expect(stats[0]?.average).toBe(6)
    expect(stats[0]?.stdDev).toBe(0)
    expect(stats[1]?.average).toBe(3)
  })

  it('returns nulls for beers nobody rated', () => {
    const [stat] = computeBeerStats([beer('x', 1, 'Ukjent')], ratings)
    expect(stat).toMatchObject({ count: 0, average: null, stdDev: null })
  })
})

describe('computeRaterStats', () => {
  it('measures distance to the other participants, not including yourself', () => {
    const kari = computeRaterStats(people, ratings).find((stat) => stat.participant.id === 'kari')
    // a: |6-6| = 0 · b: |1-4| = 3 · c: |4-3.5| = 0.5 → 3.5 / 3
    expect(kari?.deviation).toBeCloseTo(3.5 / 3)
  })
})

describe('computeAwards', () => {
  it('reveals the best beer last', () => {
    const awards = computeAwards(beers, people, ratings)
    expect(awards.at(-1)?.id).toBe('best-beer')
    expect(awards.at(-1)?.winners).toEqual(['Aass'])
  })

  it('finds lowest, most divisive and kindest/harshest', () => {
    expect(byId('worst-beer')?.winners).toEqual(['Borg'])
    expect(byId('divisive-beer')?.winners).toEqual(['Borg'])
    expect(byId('kind-rater')?.winners).toEqual(['Ola'])
    expect(byId('harsh-rater')?.winners).toEqual(['Kari', 'Per'])
  })

  it('keeps every winner on a tie', () => {
    const tied = [rating('kari', 'a', 3), rating('ola', 'a', 3)]
    const awards = computeAwards([beers[0] as Beer], people.slice(0, 2), tied)
    expect(awards.find((award) => award.id === 'kind-rater')?.winners).toEqual(['Kari', 'Ola'])
  })

  it('skips the divisive award when everyone agrees', () => {
    const agreed = [rating('kari', 'a', 4), rating('ola', 'a', 4)]
    expect(computeAwards(beers, people, agreed).some((award) => award.id === 'divisive-beer')).toBe(false)
  })

  it('returns nothing without ratings', () => {
    expect(computeAwards(beers, people, [])).toEqual([])
  })
})

describe('taste twins award', () => {
  it('names the two guests who rated most alike', () => {
    // kari vs per: gaps 0, 1, 1 → most alike pair.
    expect(byId('taste-twins')).toMatchObject({ winners: ['Kari', 'Per'], score: 87, scoreDecimals: 0 })
  })

  it('is left out with only two guests', () => {
    expect(computeAwards(beers, people.slice(0, 2), ratings).some((award) => award.id === 'taste-twins')).toBe(false)
  })
})
