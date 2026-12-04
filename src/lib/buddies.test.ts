import { describe, expect, it } from 'vitest'
import { computeTasteMatches, findBuddies, mostAlikePair } from './buddies'
import type { Participant, Rating } from './types'

const person = (id: string): Participant => ({ id, name: id, avatar_path: null, created_at: '' })

const rating = (participant_id: string, beer_id: string, score: number, tags: string[] = []): Rating => ({
  participant_id,
  beer_id,
  score,
  comment: null,
  tags,
  created_at: '',
  updated_at: '',
})

const people = ['kari', 'ola', 'per'].map(person)

const ratings = [
  rating('kari', 'a', 6, ['karamell']), rating('ola', 'a', 6, ['karamell', 'malt']), rating('per', 'a', 1),
  rating('kari', 'b', 2), rating('ola', 'b', 3), rating('per', 'b', 6),
  rating('kari', 'c', 4), rating('ola', 'c', 4), rating('per', 'c', 2),
]

describe('computeTasteMatches', () => {
  it('scores each pair by the mean gap on shared beers', () => {
    const matches = computeTasteMatches(people, ratings, 3)
    const kariOla = matches.find((match) => match.a.id === 'kari' && match.b.id === 'ola')
    // Gaps 0, 1, 0 → mean 1/3 → 1 - (1/3)/5 = 93 %.
    expect(kariOla).toMatchObject({ shared: 3, identical: 2, percent: 93, sharedTags: ['Karamell'] })
    expect(matches).toHaveLength(3)
  })

  it('skips pairs with too few beers in common', () => {
    const partial = [...ratings.filter((r) => r.participant_id !== 'per'), rating('per', 'a', 3)]
    const matches = computeTasteMatches(people, partial, 3)
    expect(matches.map((match) => `${match.a.id}-${match.b.id}`)).toEqual(['kari-ola'])
  })

  it('lowers the minimum when the evening had fewer beers', () => {
    const two = ratings.filter((r) => r.beer_id !== 'c')
    expect(computeTasteMatches(people, two, 2)).toHaveLength(3)
  })
})

describe('findBuddies', () => {
  const matches = computeTasteMatches(people, ratings, 3)

  it('picks the closest and the most opposite person, oriented to the guest', () => {
    const result = findBuddies('ola', matches)
    expect(result?.buddy.a.id).toBe('ola')
    expect(result?.buddy.b.id).toBe('kari')
    expect(result?.nemesis?.b.id).toBe('per')
  })

  it('leaves out the nemesis when there is only one other person', () => {
    const two = computeTasteMatches(people.slice(0, 2), ratings, 3)
    expect(findBuddies('kari', two)?.nemesis).toBeNull()
  })

  it('returns null for someone who cannot be compared', () => {
    expect(findBuddies('nobody', matches)).toBeNull()
  })
})

describe('mostAlikePair', () => {
  it('returns the highest match, or null when empty', () => {
    expect(mostAlikePair(computeTasteMatches(people, ratings, 3))?.percent).toBe(93)
    expect(mostAlikePair([])).toBeNull()
  })
})
