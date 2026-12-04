import { useCallback, useSyncExternalStore } from 'react'

/**
 * Creates a React hook for one string persisted in localStorage. Every component
 * using the hook re-renders when the value changes (also across tabs). Falls back
 * to memory when storage is unavailable, e.g. in strict private mode.
 */
const createStoredValue = (storageKey: string) => {
  const listeners = new Set<() => void>()
  let memoryValue: string | null = null

  const read = (): string | null => {
    try {
      return window.localStorage.getItem(storageKey) ?? memoryValue
    } catch {
      return memoryValue
    }
  }

  const write = (next: string | null) => {
    memoryValue = next
    try {
      if (next) window.localStorage.setItem(storageKey, next)
      else window.localStorage.removeItem(storageKey)
    } catch {
      // Storage unavailable: the value just won't survive a refresh.
    }
    listeners.forEach((listener) => listener())
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    window.addEventListener('storage', listener)
    return () => {
      listeners.delete(listener)
      window.removeEventListener('storage', listener)
    }
  }

  const useValue = (): [string | null, (next: string | null) => void] => {
    const value = useSyncExternalStore(subscribe, read, () => null)
    const setValue = useCallback((next: string | null) => write(next), [])
    return [value, setValue]
  }

  return { useValue, read, write }
}

const participantStore = createStoredValue('juleol.participantId')
const adminStore = createStoredValue('juleol.adminKey')

/**
 * The participant id for this device, so a refresh or a locked phone never
 * creates a duplicate participant.
 */
export const useParticipantId = participantStore.useValue

/**
 * The admin key this device is logged in with, or `null`. The key is only ever
 * verified server-side (RPC `admin_check`); storing it here just keeps you logged in.
 */
export const useAdminKey = adminStore.useValue

/**
 * Supports the old `?admin=<key>` link: moves the key into storage and removes it
 * from the address bar so it isn't shared by accident. Runs once at startup.
 */
export const adoptAdminKeyFromUrl = (): void => {
  const url = new URL(window.location.href)
  const key = url.searchParams.get('admin')
  if (!key) return
  adminStore.write(key)
  url.searchParams.delete('admin')
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
}
