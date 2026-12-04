/** Phase of the evening, controlled by the admin. */
export type SessionStatus = 'lobby' | 'tasting' | 'results'

/** The single shared session row (id is always 1). */
export interface Session {
  id: number
  status: SessionStatus
  current_beer_id: string | null
  blind: boolean
  awards_revealed: number
  /** Set while the shot roulette is showing on every phone (migration 0006). */
  roulette_opened_at?: string | null
  updated_at: string
}

export interface Beer {
  id: string
  position: number
  name: string
  brewery: string | null
  style: string | null
  abv: number | null
  /** Short description shown after the reveal (migration 0007). */
  description?: string | null
  /** File name in the public `beer-photos` bucket, shown after the reveal (migration 0007). */
  photo_path?: string | null
  revealed: boolean
  created_at: string
}

export interface Participant {
  id: string
  name: string
  /** File name in the public `avatars` bucket, or `null` without a photo. */
  avatar_path: string | null
  created_at: string
}

/** A dice score (1–6) from one participant for one beer. */
export interface Rating {
  participant_id: string
  beer_id: string
  score: number
  comment: string | null
  /** Tasting-note tag ids (migration 0004). Missing on older databases. */
  tags?: string[]
  created_at: string
  updated_at: string
}

/** A guest's guess at which beer is in the glass during blind tasting. */
export interface Guess {
  participant_id: string
  /** The beer being tasted. */
  beer_id: string
  /** The beer or decoy the guest thinks it is. Correct when equal to `beer_id`. */
  guessed_id: string
  created_at: string
  updated_at: string
}

/** The admin's reminder to one guest about the beer being tasted (migration 0005). */
export interface Nudge {
  id: string
  participant_id: string
  beer_id: string
  created_at: string
}

/** A "lure øl": shown only as a guess option, never tasted or rated. */
export interface Decoy {
  id: string
  name: string
  brewery: string | null
  created_at: string
}

/** Something a guest can pick when guessing: a real beer or a decoy. */
export type GuessOption = Pick<Beer, 'id' | 'name' | 'brewery'>

/** Fields the admin can edit on a beer. */
export interface BeerInput {
  id?: string
  name: string
  brewery?: string
  style?: string
  abv?: number | null
  description?: string
  /** A new compressed photo, `null` to remove the current one, or left out to keep it. */
  photo?: Blob | null
}

/** One spin of the shot roulette (migration 0006). */
export interface RouletteSpin {
  id: string
  winner_id: string
  /** Guests on the wheel, in wheel order, when it was spun. */
  participant_ids: string[]
  beer_id: string | null
  spun_at: string
}
