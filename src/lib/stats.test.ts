import { describe, expect, it } from 'vitest'
import {
  computeAbvPoints,
  computeBeerSpread,
  computeDistribution,
  computeFunFacts,
  computeJudgeDeltas,
  correlation,
} from './stats'
import type { Beer, Participant, Rating } from './types'

const beer = (id: string, position: number, abv: number | null): Beer => ({
  id,
  position,
  name: id.toUpperCase(),
  brewery: null,
  style: null,
  abv,
  revealed: true,
  created_at: '',
})
const person = (id: string): Participant => ({ id, name: id, avatar_path: null, created_at: '' })
const rating = (participant_id: string, beer_id: string, score: number, comment: string | null = null): Rating => ({
  participant_id,
  beer_id,
  score,
  comment,
  created_at: '',
  updated_at: '',
})

const beers = [beer('a', 1, 4.5), beer('b', 2, 6.5), beer('c', 3, 9), beer('d', 4, null)]
const people = [person('kari'), person('ola')]
const ratings = [
  rating('kari', 'a', 2, 'tynn'),
  rating('ola', 'a', 4),
  rating('kari', 'b', 4),
  rating('ola', 'b', 6, 'nydelig, krydret'),
  rating('kari', 'c', 5),
  rating('ola', 'c', 6),
]

describe('stats', () => {
  it('sorts beers by average with min/max and skips unrated beers', () => {
    const spread = computeBeerSpread(beers, ratings)
    expect(spread.map((stat) => stat.beer.id)).toEqual(['c', 'b', 'a'])
    expect(spread[2]).toMatchObject({ min: 2, max: 4, average: 3 })
  })

  it('counts every dice face', () => {
    expect(computeDistribution(ratings)).toEqual([0, 1, 0, 2, 1, 2])
  })

  it('measures each judge against the beer averages, strictest first', () => {
    const deltas = computeJudgeDeltas(people, beers, ratings)
    expect(deltas.map((judge) => judge.participant.id)).toEqual(['kari', 'ola'])
    expect(deltas[0]?.delta).toBeCloseTo(-(1 + 1 + 0.5) / 3)
  })

  it('pairs ABV with average and correlates them', () => {
    const points = computeAbvPoints(beers, ratings)
    expect(points).toHaveLength(3)
    expect(correlation(points.map((point) => ({ x: point.abv, y: point.average })))).toBeGreaterThan(0.9)
    expect(correlation([{ x: 1, y: 1 }, { x: 2, y: 2 }])).toBeNull()
  })

  it('finds fun facts', () => {
    const facts = computeFunFacts(people, ratings)
    expect(facts.find((fact) => fact.id === 'sixes')?.value).toBe('ola')
    expect(facts.find((fact) => fact.id === 'chatty')?.value).toBe('ola')
    expect(facts.some((fact) => fact.id === 'ones')).toBe(false)
  })
})
