import { ratingTags } from './tags'
import type { Nudge, Participant, Rating } from './types'

/** What one guest has filled in for one beer. */
export interface GuestProgress {
  participant: Participant
  rated: boolean
  /** Wrote a comment or picked at least one tag. */
  noted: boolean
}

/** Rating and note status for every guest on the given beer, in join order. */
export const computeProgress = (
  participants: readonly Participant[],
  ratings: readonly Rating[],
  beerId: string,
): GuestProgress[] =>
  participants.map((participant) => {
    const rating = ratings.find((candidate) => candidate.beer_id === beerId && candidate.participant_id === participant.id)
    return {
      participant,
      rated: rating !== undefined,
      noted: rating !== undefined && (Boolean(rating.comment) || ratingTags(rating).length > 0),
    }
  })

/** Guests worth a reminder: anyone without a dice score or without a note. */
export const needsReminder = (progress: GuestProgress): boolean => !progress.rated || !progress.noted

/** Reminders older than this are ignored, e.g. after reopening the app later. */
export const NUDGE_MAX_AGE_MS = 10 * 60 * 1000

/** The newest reminder for this guest about this beer, if it is recent. */
export const latestNudge = (
  nudges: readonly Nudge[],
  participantId: string,
  beerId: string,
  now = Date.now(),
): Nudge | undefined =>
  nudges
    .filter((nudge) => nudge.participant_id === participantId && nudge.beer_id === beerId)
    .filter((nudge) => now - new Date(nudge.created_at).getTime() < NUDGE_MAX_AGE_MS)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
