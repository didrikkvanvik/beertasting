import { useEffect, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Animates a number from 0 to `target` (ease-out) when `animate` is true.
 * Returns the final value straight away for reduced-motion users.
 */
export const useCountUp = (target: number, animate: boolean, durationMs = 1100): number => {
  const skip = !animate || prefersReducedMotion()
  const [value, setValue] = useState(skip ? target : 0)

  useEffect(() => {
    if (skip) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1)
      setValue(target * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, skip, durationMs])

  return skip ? target : value
}

/**
 * Like {@link useCountUp}, but holds at 0 until `start` turns true (e.g. when the
 * number scrolls into view) and then counts up once.
 */
export const useCountUpWhen = (target: number, start: boolean, durationMs = 1100): number => {
  const reduced = prefersReducedMotion()
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!start || reduced) return
    let frame = 0
    const startedAt = performance.now()
    const tick = (now: number) => {
      const progress = Math.min((now - startedAt) / durationMs, 1)
      setValue(target * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [start, reduced, target, durationMs])

  if (reduced) return target
  return start ? value : 0
}
