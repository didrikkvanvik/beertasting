import { useCallback, useRef } from 'react'

const WINDOW_MS = 700

/**
 * Returns a click handler that calls `onTripleTap` after three taps in quick
 * succession. Used for the hidden admin login.
 */
export const useTripleTap = (onTripleTap: () => void): (() => void) => {
  const taps = useRef<number[]>([])

  return useCallback(() => {
    const now = Date.now()
    taps.current = [...taps.current.filter((time) => now - time < WINDOW_MS), now]
    if (taps.current.length >= 3) {
      taps.current = []
      onTripleTap()
    }
  }, [onTripleTap])
}
