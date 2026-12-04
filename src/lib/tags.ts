import type { Rating } from './types'

/** A tasting-note tag. The id is stored in the database, the label is shown. */
export interface TasteTag {
  id: string
  label: string
}

/** Tags a guest can tap, roughly grouped: christmas flavours, malt, character, body. */
export const TASTE_TAGS: readonly TasteTag[] = [
  { id: 'julekrydder', label: 'Julekrydder' },
  { id: 'pepperkake', label: 'Pepperkake' },
  { id: 'karamell', label: 'Karamell' },
  { id: 'sirup', label: 'Sirup' },
  { id: 'sjokolade', label: 'Sjokolade' },
  { id: 'kaffe', label: 'Kaffe' },
  { id: 'malt', label: 'Malt' },
  { id: 'brodskorpe', label: 'Brødskorpe' },
  { id: 'notter', label: 'Nøtter' },
  { id: 'fruktig', label: 'Fruktig' },
  { id: 'royk', label: 'Røyk' },
  { id: 'sot', label: 'Søt' },
  { id: 'bitter', label: 'Bitter' },
  { id: 'torr', label: 'Tørr' },
  { id: 'fyldig', label: 'Fyldig' },
  { id: 'lett', label: 'Lett' },
] as const

/** The database caps a rating at this many tags. */
export const MAX_TAGS = 8

const labels = new Map(TASTE_TAGS.map((tag) => [tag.id, tag.label]))

/** Display label for a tag id; unknown ids are shown as-is. */
export const tagLabel = (id: string): string => labels.get(id) ?? id

/** Tags on a rating; older databases without the column give an empty list. */
export const ratingTags = (rating: Pick<Rating, 'tags'>): readonly string[] => rating.tags ?? []

export interface TagCount {
  id: string
  label: string
  count: number
}

/**
 * Most used tags, most popular first; ties keep the order of {@link TASTE_TAGS}
 * so the result is stable. Pass `beerId` to look at one beer only.
 */
export const topTags = (ratings: readonly Rating[], limit = 3, beerId?: string): TagCount[] => {
  const counts = new Map<string, number>()
  for (const rating of ratings) {
    if (beerId && rating.beer_id !== beerId) continue
    for (const id of ratingTags(rating)) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  const order = (id: string) => {
    const index = TASTE_TAGS.findIndex((tag) => tag.id === id)
    return index === -1 ? TASTE_TAGS.length : index
  }
  return [...counts.entries()]
    .sort(([a, countA], [b, countB]) => countB - countA || order(a) - order(b))
    .slice(0, limit)
    .map(([id, count]) => ({ id, label: tagLabel(id), count }))
}
