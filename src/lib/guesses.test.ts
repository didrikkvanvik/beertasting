import { describe, expect, it } from 'vitest'
import { computeAwards } from './awards'
import { computeGuessFacts, computeGuesserStats, pickBestNose, summarizeBeerGuesses } from './guesses'
import type { Beer, Guess, Participant } from './types'

const beer = (id: string, position: number): Beer => ({
  id,
  position,
  name: id.toUpperCase(),
  brewery: null,
  style: null,
  abv: null,
  revealed: true,
  created_at: '',
})
const person = (id: string): Participant => ({ id, name: id, avatar_path: null, created_at: '' })
const guess = (participant_id: string, beer_id: string, guessed_id: string): Guess => ({
  participant_id,
  beer_id,
  guessed_id,
  created_at: '',
  updated_at: '',
})

const beers = [beer('a', 1), beer('b', 2), beer('c', 3)]
const people = [person('knut'), person('ola'), person('per')]

describe('guesses', () => {
  it('summarizes guesses per beer, counting decoy picks as wrong', () => {
    const guesses = [guess('knut', 'a', 'a'), guess('ola', 'a', 'decoy'), guess('per', 'b', 'a')]
    expect(summarizeBeerGuesses('a', guesses)).toEqual({ total: 2, correct: 1 })
  })

  it('breaks ties for best nose by the earliest correct guess', () => {
    const guesses = [
      guess('knut', 'b', 'b'), guess('knut', 'c', 'c'),
      guess('ola', 'a', 'a'), guess('ola', 'c', 'c'),
      guess('per', 'a', 'b'),
    ]
    const winners = pickBestNose(computeGuesserStats(beers, people, guesses))
    expect(winners?.map((stat) => stat.participant.id)).toEqual(['ola'])
  })

  it('shares best nose when still tied, and skips it when nobody is right', () => {
    const tied = [guess('knut', 'a', 'a'), guess('ola', 'a', 'a')]
    expect(pickBestNose(computeGuesserStats(beers, people, tied))).toHaveLength(2)
    expect(pickBestNose(computeGuesserStats(beers, people, [guess('per', 'a', 'b')]))).toBeNull()
  })

  it('adds a whole-number best-nose award', () => {
    const award = computeAwards(beers, people, [], [guess('knut', 'a', 'a'), guess('knut', 'b', 'b')]).find(
      (candidate) => candidate.id === 'best-nose',
    )
    expect(award).toMatchObject({ winners: ['knut'], score: 2, scoreDecimals: 0, scoreLabel: 'av 3 riktig' })
  })

  it('finds the easiest and best disguised beer', () => {
    const guesses = [guess('knut', 'a', 'a'), guess('ola', 'a', 'a'), guess('knut', 'b', 'c'), guess('ola', 'b', 'b')]
    const facts = computeGuessFacts(beers, guesses)
    expect(facts.map((fact) => [fact.id, fact.value])).toEqual([
      ['guesses', '3 av 4'],
      ['easiest-guess', 'A'],
      ['hardest-guess', 'B'],
    ])
    expect(computeGuessFacts(beers, [])).toEqual([])
  })
})
