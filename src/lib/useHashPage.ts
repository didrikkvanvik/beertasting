import { useCallback, useSyncExternalStore } from 'react'

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/**
 * A sub-page kept in the URL hash (e.g. `#vurderinger`), so the phone's back
 * button closes it and a reload keeps you there. Search params like `?admin=`
 * are left alone.
 */
export const useHashPage = (name: string): [open: boolean, setOpen: (open: boolean) => void] => {
  const open = useSyncExternalStore(subscribe, () => window.location.hash === `#${name}`, () => false)

  const setOpen = useCallback(
    (next: boolean) => {
      if (next === (window.location.hash === `#${name}`)) return
      if (next) {
        window.location.hash = name
      } else if (window.history.state?.hashPage === name) {
        // We pushed this entry ourselves: going back keeps history tidy.
        window.history.back()
      } else {
        const { pathname, search } = window.location
        window.history.replaceState(null, '', `${pathname}${search}`)
        window.dispatchEvent(new HashChangeEvent('hashchange'))
      }
      if (next) {
        window.history.replaceState({ hashPage: name }, '')
        window.scrollTo({ top: 0 })
      }
    },
    [name],
  )

  return [open, setOpen]
}
