import { describe, expect, it } from 'vitest'
import { ratingTags, tagLabel, topTags } from './tags'
import type { Rating } from './types'

const rating = (participant_id: string, beer_id: string, tags?: string[]): Rating => ({
  participant_id,
  beer_id,
  score: 4,
  comment: null,
  tags,
  created_at: '',
  updated_at: '',
})

describe('tags', () => {
  const ratings = [
    rating('a', 'x', ['karamell', 'malt']),
    rating('b', 'x', ['malt', 'julekrydder']),
    rating('c', 'x', ['malt', 'karamell']),
    rating('a', 'y', ['bitter']),
    rating('b', 'y'),
  ]

  it('ranks tags by count, ties in list order, optionally per beer', () => {
    expect(topTags(ratings, 3, 'x')).toEqual([
      { id: 'malt', label: 'Malt', count: 3 },
      { id: 'karamell', label: 'Karamell', count: 2 },
      { id: 'julekrydder', label: 'Julekrydder', count: 1 },
    ])
    expect(topTags(ratings, 1, 'y')).toEqual([{ id: 'bitter', label: 'Bitter', count: 1 }])
    expect(topTags(ratings, 2).map((tag) => tag.id)).toEqual(['malt', 'karamell'])
  })

  it('copes with ratings from before tags existed and unknown ids', () => {
    expect(ratingTags(rating('a', 'x'))).toEqual([])
    expect(tagLabel('ukjent')).toBe('ukjent')
    expect(tagLabel('notter')).toBe('Nøtter')
  })
})
