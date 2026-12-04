import { describe, expect, it } from 'vitest'
import { computeProgress, latestNudge, needsReminder } from './nudges'
import type { Nudge, Participant, Rating } from './types'

const person = (id: string): Participant => ({ id, name: id, avatar_path: null, created_at: '' })
const rating = (participant_id: string, comment: string | null, tags: string[] = []): Rating => ({
  participant_id,
  beer_id: 'x',
  score: 4,
  comment,
  tags,
  created_at: '',
  updated_at: '',
})

describe('nudges', () => {
  it('tracks dice and note per guest, and who needs a reminder', () => {
    const progress = computeProgress(
      [person('a'), person('b'), person('c'), person('d')],
      [rating('a', 'Godt'), rating('b', null, ['malt']), rating('c', null)],
      'x',
    )
    expect(progress.map(({ rated, noted }) => [rated, noted])).toEqual([
      [true, true],
      [true, true],
      [true, false],
      [false, false],
    ])
    expect(progress.filter(needsReminder).map((entry) => entry.participant.id)).toEqual(['c', 'd'])
  })

  it('picks the newest recent reminder for this guest and beer', () => {
    const now = Date.parse('2026-12-05T20:00:00Z')
    const nudge = (id: string, minutesAgo: number, participant_id = 'a', beer_id = 'x'): Nudge => ({
      id,
      participant_id,
      beer_id,
      created_at: new Date(now - minutesAgo * 60_000).toISOString(),
    })
    const nudges = [nudge('old', 30), nudge('n1', 5), nudge('n2', 1), nudge('other', 0, 'b'), nudge('prev', 0, 'a', 'y')]
    expect(latestNudge(nudges, 'a', 'x', now)?.id).toBe('n2')
    expect(latestNudge([nudge('old', 30)], 'a', 'x', now)).toBeUndefined()
  })
})
