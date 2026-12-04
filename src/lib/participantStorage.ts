import { useCallback, useSyncExternalStore } from 'react'

const STORAGE_KEY = 'juleol.participantId'
const listeners = new Set<() => void>()
/** Fallback for browsers where localStorage is unavailable (e.g. strict private mode). */
let memoryId: string | null = null

const read = (): string | null => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? memoryId
  } catch {
    return memoryId
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

/**
 * The participant id for this device, persisted in localStorage so a refresh or a
 * locked phone never creates a duplicate participant.
 */
export const useParticipantId = (): [string | null, (id: string | null) => void] => {
  const id = useSyncExternalStore(subscribe, read, () => null)

  const setId = useCallback((next: string | null) => {
    memoryId = next
    try {
      if (next) window.localStorage.setItem(STORAGE_KEY, next)
      else window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Private mode without storage: the id just won't survive a refresh.
    }
    listeners.forEach((listener) => listener())
  }, [])

  return [id, setId]
}
