import { useId } from 'react'
import { cn } from '../lib/cn'
import { Die } from './Die'

const LABELS = ['', 'Elendig', 'Svak', 'Grei', 'God', 'Veldig god', 'Juleøl i verdensklasse'] as const

interface DiceRatingProps {
  value: number | null
  onChange: (value: number) => void
  disabled?: boolean
  /** Visible legend. Defaults to «Ditt terningkast». */
  label?: string
}

/**
 * Dice score picker built on native radio inputs, so keyboard arrows and screen
 * readers work out of the box.
 */
export const DiceRating = ({ value, onChange, disabled = false, label = 'Ditt terningkast' }: DiceRatingProps) => {
  const name = useId()

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-3 text-sm font-medium text-snow">{label}</legend>
      <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {[1, 2, 3, 4, 5, 6].map((score) => (
          <label
            key={score}
            className={cn(
              'group relative flex cursor-pointer flex-col items-center rounded-xl p-1.5 transition',
              'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-400',
              'has-checked:ring-1 has-checked:ring-gold-400/70',
              'hover:bg-white/5',
            )}
          >
            <input
              type="radio"
              name={name}
              value={score}
              checked={value === score}
              onChange={() => onChange(score)}
              className="peer sr-only"
            />
            <span className="sr-only">{`${score}: ${LABELS[score]}`}</span>
            <Die
              value={score}
              tone={value === score ? 'gold' : value === null ? 'snow' : 'muted'}
              className="w-full max-w-14 peer-checked:animate-pop"
            />
          </label>
        ))}
      </div>
      <p className="mt-3 h-5 text-center text-sm text-gold-300" aria-live="polite">
        {value ? LABELS[value] : ''}
      </p>
    </fieldset>
  )
}
