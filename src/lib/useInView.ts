import { useEffect, useRef, useState } from 'react'

/**
 * Turns true the first time the element is at least `threshold` visible, and
 * stays true. Used to start chart animations when they scroll into view.
 */
export const useInView = <T extends Element>(threshold = 0.25) => {
  const ref = useRef<T>(null)
  // Without IntersectionObserver (very old browsers) just show everything.
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    const element = ref.current
    if (!element || inView) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [inView, threshold])

  return { ref, inView }
}
