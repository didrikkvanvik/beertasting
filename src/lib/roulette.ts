import { joinNames } from './format'
import type { FunFact } from './stats'
import type { Participant, RouletteSpin } from './types'

/** How long one spin takes, on every phone. */
export const SPIN_MS = 6500

/** Whole turns the wheel makes before it settles. */
const TURNS = 6

/** The spin that belongs to the wheel that is open now: the newest one since it opened. */
export const currentSpin = (spins: readonly RouletteSpin[], openedAt: string | null | undefined): RouletteSpin | null => {
  if (!openedAt) return null
  const since = Date.parse(openedAt)
  return (
    spins
      .filter((spin) => Date.parse(spin.spun_at) >= since)
      .sort((a, b) => Date.parse(b.spun_at) - Date.parse(a.spun_at))[0] ?? null
  )
}

/** The spin before `spin` in the same opening, so a re-spin starts where the last one stopped. */
export const previousSpin = (
  spins: readonly RouletteSpin[],
  spin: RouletteSpin,
  openedAt: string | null | undefined,
): RouletteSpin | null => {
  const since = openedAt ? Date.parse(openedAt) : 0
  const before = Date.parse(spin.spun_at)
  return (
    spins
      .filter((other) => {
        const at = Date.parse(other.spun_at)
        return at >= since && at < before
      })
      .sort((a, b) => Date.parse(b.spun_at) - Date.parse(a.spun_at))[0] ?? null
  )
}

/**
 * Guests on the wheel, in wheel order. After a spin, that spin's stored order is used,
 * so everyone sees the same wheel even if someone joined in the meantime.
 */
export const wheelGuests = (participants: readonly Participant[], spin: RouletteSpin | null): Participant[] => {
  if (!spin) return [...participants]
  const byId = new Map(participants.map((participant) => [participant.id, participant]))
  return spin.participant_ids.flatMap((id) => byId.get(id) ?? [])
}

/** Small stable hash, so each spin lands at the same spot within the slice on every phone. */
const hash = (text: string): number => {
  let value = 0
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0
  return value
}

/**
 * Final wheel rotation in degrees for landing `winnerIndex` under the pointer at the top.
 * Always turns forward from `fromDegrees`, at least `TURNS` full turns.
 */
export const landingRotation = (winnerIndex: number, count: number, spinId: string, fromDegrees = 0): number => {
  const slice = 360 / count
  // Somewhere inside the slice, never on its edge.
  const offset = ((hash(spinId) % 1000) / 1000 - 0.5) * slice * 0.6
  const target = 360 - ((winnerIndex + 0.5) * slice + offset)
  const from = ((fromDegrees % 360) + 360) % 360
  const forward = (((target - from) % 360) + 360) % 360
  return fromDegrees + TURNS * 360 + forward
}

/** Where a spin ends, given the spin and the guests in wheel order. `null` if the winner is gone. */
export const spinEnd = (spin: RouletteSpin, guests: readonly Participant[], fromDegrees = 0): number | null => {
  const index = guests.findIndex((guest) => guest.id === spin.winner_id)
  return index < 0 ? null : landingRotation(index, guests.length, spin.id, fromDegrees)
}

/** Shots per guest, most first; guests without shots are left out. */
export const shotCounts = (
  participants: readonly Participant[],
  spins: readonly RouletteSpin[],
): { participant: Participant; shots: number }[] =>
  participants
    .map((participant) => ({ participant, shots: spins.filter((spin) => spin.winner_id === participant.id).length }))
    .filter((entry) => entry.shots > 0)
    .sort((a, b) => b.shots - a.shots)

/** "Flest shots" for the stats page, once the roulette has been used. */
export const computeShotFacts = (participants: readonly Participant[], spins: readonly RouletteSpin[]): FunFact[] => {
  const counts = shotCounts(participants, spins)
  const top = counts[0]?.shots
  if (!top) return []
  const leaders = counts.filter((entry) => entry.shots === top).map((entry) => entry.participant.name)
  return [
    {
      id: 'shots',
      emoji: '🥃',
      label: leaders.length > 1 ? 'Flest shots (delt)' : 'Flest shots',
      value: joinNames(leaders),
      detail: `${top} ${top === 1 ? 'shot' : 'shots'} · ${spins.length} totalt`,
    },
  ]
}
