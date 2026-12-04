import { useEffect, useRef, useState } from 'react'
import { AVATAR_PHOTO, compressPhoto, type CompressOptions } from './photos'

interface PickedPhoto {
  blob: Blob
  previewUrl: string
}

/**
 * Local state for a picked photo: compresses it and exposes a preview URL that is
 * revoked again when replaced or unmounted. Defaults to selfie size.
 */
export const usePhoto = (options: CompressOptions = AVATAR_PHOTO) => {
  const [picked, setPicked] = useState<PickedPhoto | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const latestUrl = useRef<string | null>(null)

  useEffect(
    () => () => {
      if (latestUrl.current) URL.revokeObjectURL(latestUrl.current)
    },
    [],
  )

  const pick = async (file: File): Promise<Blob | null> => {
    setIsProcessing(true)
    setError(null)
    try {
      const blob = await compressPhoto(file, options)
      if (latestUrl.current) URL.revokeObjectURL(latestUrl.current)
      const previewUrl = URL.createObjectURL(blob)
      latestUrl.current = previewUrl
      setPicked({ blob, previewUrl })
      return blob
    } catch {
      setError(new Error('Klarte ikke å lese bildet. Prøv igjen.'))
      return null
    } finally {
      setIsProcessing(false)
    }
  }

  /** Forgets the picked photo, e.g. after it has been saved. */
  const clear = () => {
    if (latestUrl.current) URL.revokeObjectURL(latestUrl.current)
    latestUrl.current = null
    setPicked(null)
  }

  return {
    clear,
    photo: picked?.blob ?? null,
    previewUrl: picked?.previewUrl ?? null,
    error,
    isProcessing,
    pick,
  }
}
