import { getSupabase } from './supabase'

/** Public Storage buckets the app uploads to. */
export type PhotoBucket = 'avatars' | 'beer-photos'

export interface CompressOptions {
  /** Longest side in pixels after scaling. */
  maxSide: number
  /** Center-crop to a square (selfies) instead of keeping the aspect ratio (beer photos). */
  square: boolean
}

const failed = () => new Error('Klarte ikke å behandle bildet')

/** Output size for a photo, never scaled up. */
export const targetSize = (width: number, height: number, { maxSide, square }: CompressOptions) => {
  if (square) {
    const side = Math.min(width, height, maxSide)
    return { width: side, height: side }
  }
  const scale = Math.min(1, maxSide / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/**
 * Scales a photo down to a JPEG small enough for party wifi, optionally center-cropped to a square.
 */
export const compressPhoto = async (file: Blob, options: CompressOptions): Promise<Blob> => {
  // createImageBitmap respects EXIF orientation, so phone photos aren't sideways.
  const bitmap = await createImageBitmap(file)
  const { width, height } = targetSize(bitmap.width, bitmap.height, options)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw failed()

  if (options.square) {
    const side = Math.min(bitmap.width, bitmap.height)
    context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, width, height)
  } else {
    context.drawImage(bitmap, 0, 0, width, height)
  }
  bitmap.close()

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(failed())), 'image/jpeg', 0.82)
  })
}

/** Uploads a compressed photo under a random name and returns that name. */
export const uploadPhoto = async (bucket: PhotoBucket, photo: Blob): Promise<string> => {
  const path = `${crypto.randomUUID()}.jpg`
  const { error } = await getSupabase().storage.from(bucket).upload(path, photo, {
    contentType: 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw new Error(`Bildeopplasting feilet: ${error.message}`)
  return path
}

/** Public URL for a file name in one of the photo buckets. */
export const photoUrl = (bucket: PhotoBucket, path: string): string =>
  getSupabase().storage.from(bucket).getPublicUrl(path).data.publicUrl

/** Selfies: 256×256, ~15–30 kB. */
export const AVATAR_PHOTO: CompressOptions = { maxSide: 256, square: true }

/** Beer photos keep their shape so the whole bottle fits; ~80–150 kB. */
export const BEER_PHOTO: CompressOptions = { maxSide: 900, square: false }
