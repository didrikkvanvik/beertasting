import { cn } from '../lib/cn'

/** Pip positions on a 3×3 grid (0 = top-left, 8 = bottom-right). */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

interface DieProps {
  value: number
  className?: string
  /** Visual style: solid snow die or a muted outline. */
  tone?: 'snow' | 'gold' | 'muted'
}

/** A decorative die face. Always pair it with a text label for screen readers. */
export const Die = ({ value, className, tone = 'snow' }: DieProps) => {
  const pips = PIPS[value] ?? []
  return (
    <svg
      viewBox="0 0 30 30"
      aria-hidden="true"
      className={cn(
        'size-12 shrink-0',
        tone === 'snow' && 'fill-pine-700 text-snow/85',
        tone === 'gold' && 'fill-gold-400 text-pine-950',
        tone === 'muted' && 'fill-pine-700/50 text-pine-300/60',
        className,
      )}
    >
      <rect x="1" y="1" width="28" height="28" rx="7" className="stroke-white/8" strokeWidth="1" />
      {pips.map((pip) => (
        <circle key={pip} cx={8 + (pip % 3) * 7} cy={8 + Math.floor(pip / 3) * 7} r="2.3" fill="currentColor" />
      ))}
    </svg>
  )
}
