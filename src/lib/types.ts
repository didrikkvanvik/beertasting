/** Phase of the evening, controlled by the admin. */
export type SessionStatus = 'lobby' | 'tasting' | 'results'

/** The single shared session row (id is always 1). */
export interface Session {
  id: number
  status: SessionStatus
  current_beer_id: string | null
  blind: boolean
  awards_revealed: number
  updated_at: string
}

export interface Beer {
  id: string
  position: number
  name: string
  brewery: string | null
  style: string | null
  abv: number | null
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
  created_at: string
  updated_at: string
}

/** Fields the admin can edit on a beer. */
export interface BeerInput {
  id?: string
  name: string
  brewery?: string
  style?: string
  abv?: number | null
}
