import { useEffect, useRef, useState } from 'react'
import { cn } from '../lib/cn'
import { rollFrames } from '../lib/diceRoll'
import { formatScore } from '../lib/format'
import { useCountUpWhen } from '../lib/useCountUp'
import { Die } from './Die'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface RollingDieProps {
  /** The score to land on; rounded to the nearest face. */
  value: number
  /** Wait this long after mounting before the die is thrown. */
  delayMs?: number
  tone?: 'snow' | 'gold' | 'muted'
  className?: string
  /** Called once when the die comes to rest (right away for reduced-motion users). */
  onLand?: () => void
}

type Phase = 'waiting' | 'rolling' | 'landed'

/**
 * A die that is thrown in, tumbles through random faces and lands on `value`.
 * Rolls once per mount, so give it a `key` to roll again. Decorative: pair it with text.
 * Users who prefer reduced motion get the final face straight away.
 */
export const RollingDie = ({ value, delayMs = 0, tone = 'gold', className, onLand }: RollingDieProps) => {
  const target = Math.min(6, Math.max(1, Math.round(value)))
  const [reduced] = useState(prefersReducedMotion)
  const [phase, setPhase] = useState<Phase>(reduced ? 'landed' : 'waiting')
  const [face, setFace] = useState(target)
  // Keep the latest callback without restarting the roll when the parent re-renders.
  const onLandRef = useRef(onLand)
  useEffect(() => {
    onLandRef.current = onLand
  }, [onLand])
  // The faces are picked once, so a late change to the average doesn't re-roll.
  const targetRef = useRef(target)

  useEffect(() => {
    if (reduced) {
      onLandRef.current?.()
      return
    }
    const timers: number[] = []
    let at = delayMs
    const frames = rollFrames(targetRef.current)
    timers.push(
      window.setTimeout(() => {
        setFace(frames[0]?.face ?? targetRef.current)
        setPhase('rolling')
      }, at),
    )
    frames.forEach((frame, index) => {
      at += frame.holdMs
      const next = frames[index + 1]
      timers.push(
        window.setTimeout(() => {
          if (next) {
            setFace(next.face)
          } else {
            setPhase('landed')
            onLandRef.current?.()
          }
        }, at),
      )
    })
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [reduced, delayMs])

  // Once landed, follow the live value (e.g. a rating edited after reveal).
  const shown = phase === 'landed' ? target : face

  return (
    <span
      aria-hidden="true"
      data-phase={phase}
      className={cn(
        'inline-flex shrink-0',
        phase === 'waiting' && 'opacity-0',
        phase === 'rolling' && 'animate-dice-tumble',
        phase === 'landed' && !reduced && 'animate-dice-land',
      )}
    >
      <Die value={shown} tone={tone} className={className} />
    </span>
  )
}

interface LandedScoreProps {
  value: number
  /** Counts up from 0 once this turns true. */
  landed: boolean
  durationMs?: number
}

/** The average as text: hidden while the die rolls, then counts up. The exact value is always there for screen readers. */
export const LandedScore = ({ value, landed, durationMs = 700 }: LandedScoreProps) => {
  const shown = useCountUpWhen(value, landed, durationMs)
  return (
    <>
      <span className="sr-only">{formatScore(value)}</span>
      <span aria-hidden="true" className={cn('tabular-nums transition-opacity', landed ? 'opacity-100' : 'opacity-0')}>
        {formatScore(shown)}
      </span>
    </>
  )
}
