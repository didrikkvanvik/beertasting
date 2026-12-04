import { describe, expect, it } from 'vitest'
import { currentSpin, landingRotation, previousSpin, shotCounts, spinEnd, wheelGuests } from './roulette'
import type { Participant, RouletteSpin } from './types'

const person = (id: string): Participant => ({ id, name: id, avatar_path: null, created_at: '' })
const spin = (id: string, winner_id: string, spun_at: string, participant_ids = ['a', 'b', 'c', 'd']): RouletteSpin => ({
  id,
  winner_id,
  participant_ids,
  beer_id: null,
  spun_at,
})

const people = ['a', 'b', 'c', 'd'].map(person)
const spins = [
  spin('old', 'a', '2026-12-05T18:00:00Z'),
  spin('s1', 'b', '2026-12-05T19:00:10Z'),
  spin('s2', 'c', '2026-12-05T19:00:30Z'),
]
const openedAt = '2026-12-05T19:00:00Z'

/** Which slice sits under the pointer at the top for a given rotation. */
const sliceAtPointer = (rotation: number, count: number) => {
  const angle = (((360 - (rotation % 360)) % 360) + 360) % 360
  return Math.floor(angle / (360 / count))
}

describe('currentSpin / previousSpin', () => {
  it('only considers spins since the wheel opened', () => {
    expect(currentSpin(spins, openedAt)?.id).toBe('s2')
    expect(previousSpin(spins, spins[2] as RouletteSpin, openedAt)?.id).toBe('s1')
    expect(previousSpin(spins, spins[1] as RouletteSpin, openedAt)).toBeNull()
    expect(currentSpin(spins, null)).toBeNull()
  })
})

describe('landingRotation', () => {
  it('lands the winner under the pointer after several forward turns', () => {
    for (let count = 2; count <= 12; count += 1) {
      for (let winner = 0; winner < count; winner += 1) {
        const rotation = landingRotation(winner, count, `spin-${count}-${winner}`, 123)
        expect(sliceAtPointer(rotation, count)).toBe(winner)
        expect(rotation - 123).toBeGreaterThanOrEqual(6 * 360)
      }
    }
  })

  it('is the same on every phone for the same spin', () => {
    expect(landingRotation(2, 5, 'abc')).toBe(landingRotation(2, 5, 'abc'))
  })
})

describe('wheelGuests / spinEnd', () => {
  it('uses the stored wheel order and skips guests who left', () => {
    const stored = spin('x', 'c', openedAt, ['c', 'gone', 'a'])
    const guests = wheelGuests(people, stored)
    expect(guests.map((guest) => guest.id)).toEqual(['c', 'a'])
    expect(spinEnd(stored, guests)).not.toBeNull()
    expect(spinEnd(spin('y', 'gone', openedAt), guests)).toBeNull()
  })
})

describe('shotCounts', () => {
  it('counts shots per guest, most first', () => {
    const counts = shotCounts(people, [...spins, spin('s3', 'c', '2026-12-05T20:00:00Z')])
    expect(counts.map((entry) => [entry.participant.id, entry.shots])).toEqual([['c', 2], ['a', 1], ['b', 1]])
  })
})
