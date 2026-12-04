import { useEffect, useRef, useState } from 'react'
import { compressPhoto } from './avatar'

interface PickedPhoto {
  blob: Blob
  previewUrl: string
}

/**
 * Local state for a picked photo: compresses it and exposes a preview URL that is
 * revoked again when replaced or unmounted.
 */
export const usePhoto = () => {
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
      const blob = await compressPhoto(file)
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

  return {
    photo: picked?.blob ?? null,
    previewUrl: picked?.previewUrl ?? null,
    error,
    isProcessing,
    pick,
  }
}
