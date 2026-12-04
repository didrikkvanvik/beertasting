import { getSupabase } from './supabase'

const BUCKET = 'avatars'
const SIZE = 256

/**
 * Center-crops a photo to a square and scales it down to 256×256 JPEG (~15–30 kB),
 * so uploads are quick on party wifi and the bucket stays tiny.
 */
export const compressPhoto = async (file: Blob): Promise<Blob> => {
  // createImageBitmap respects EXIF orientation, so phone photos aren't sideways.
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Klarte ikke å behandle bildet')
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
  bitmap.close()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Klarte ikke å behandle bildet'))),
      'image/jpeg',
      0.82,
    )
  })
}

/** Uploads a compressed photo under a random name and returns that name. */
export const uploadAvatar = async (photo: Blob): Promise<string> => {
  const path = `${crypto.randomUUID()}.jpg`
  const { error } = await getSupabase().storage.from(BUCKET).upload(path, photo, {
    contentType: 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw new Error(`Bildeopplasting feilet: ${error.message}`)
  return path
}

/** Public URL for an avatar file name. */
export const avatarUrl = (path: string): string => getSupabase().storage.from(BUCKET).getPublicUrl(path).data.publicUrl
