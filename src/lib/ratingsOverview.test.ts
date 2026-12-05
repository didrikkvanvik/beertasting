import { describe, expect, it } from 'vitest'
import { buildRatingsOverview } from './ratingsOverview'
import type { Beer, Participant, Rating } from './types'

const beer = (id: string, position: number): Beer => ({
  id,
  position,
  name: id,
  brewery: null,
  style: null,
  abv: null,
  revealed: false,
  created_at: '',
})
const person = (id: string): Participant => ({ id, name: id, avatar_path: null, created_at: '' })
const rating = (participant_id: string, beer_id: string, score: number): Rating => ({
  participant_id,
  beer_id,
  score,
  comment: null,
  tags: [],
  created_at: '',
  updated_at: '',
})

const beers = [beer('b3', 3), beer('b1', 1), beer('b2', 2)]
const people = [person('anna'), person('bo'), person('cia')]

describe('buildRatingsOverview', () => {
  it('shows beers up to the current one, in tasting order, with averages', () => {
    const overview = buildRatingsOverview(beers, people, [rating('anna', 'b1', 4), rating('bo', 'b1', 5)], {
      status: 'tasting',
      current_beer_id: 'b2',
    })
    expect(overview.map((entry) => entry.beer.id)).toEqual(['b1', 'b2'])
    expect(overview[0]).toMatchObject({ average: 4.5, ratedCount: 2 })
    expect(overview[1]).toMatchObject({ average: null, ratedCount: 0 })
  })

  it('lists every guest, best score first and missing ones last', () => {
    const [first] = buildRatingsOverview(beers, people, [rating('anna', 'b1', 2), rating('cia', 'b1', 6)], {
      status: 'tasting',
      current_beer_id: 'b1',
    })
    expect(first?.rows.map((row) => [row.participant.id, row.rating?.score ?? null])).toEqual([
      ['cia', 6],
      ['anna', 2],
      ['bo', null],
    ])
  })

  it('shows all beers in results and none in the lobby, unless they have ratings', () => {
    expect(buildRatingsOverview(beers, people, [], { status: 'results', current_beer_id: null })).toHaveLength(3)
    expect(buildRatingsOverview(beers, people, [], { status: 'lobby', current_beer_id: null })).toHaveLength(0)
    const stray = buildRatingsOverview(beers, people, [rating('bo', 'b3', 3)], { status: 'tasting', current_beer_id: 'b1' })
    expect(stray.map((entry) => entry.beer.id)).toEqual(['b1', 'b3'])
  })

  it('narrows to one guest but keeps the beer average for everyone', () => {
    const [first] = buildRatingsOverview(
      beers,
      people,
      [rating('anna', 'b1', 2), rating('bo', 'b1', 6)],
      { status: 'tasting', current_beer_id: 'b1' },
      'bo',
    )
    expect(first?.rows.map((row) => row.participant.id)).toEqual(['bo'])
    expect(first?.average).toBe(4)
  })
})
