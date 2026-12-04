import { photoUrl, uploadPhoto } from './photos'

/** Uploads a compressed beer photo and returns its file name in the `beer-photos` bucket. */
export const uploadBeerPhoto = (photo: Blob): Promise<string> => uploadPhoto('beer-photos', photo)

/** Public URL for a beer photo file name. */
export const beerPhotoUrl = (path: string): string => photoUrl('beer-photos', path)
