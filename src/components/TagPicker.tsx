import { cn } from '../lib/cn'
import { MAX_TAGS, TASTE_TAGS } from '../lib/tags'

interface TagPickerProps {
  value: readonly string[]
  onChange: (tags: string[]) => void
  disabled?: boolean
}

/**
 * Multi-select tasting-note tags as toggle buttons (`aria-pressed`). Tapping a
 * selected tag removes it; at {@link MAX_TAGS} the rest are disabled.
 */
export const TagPicker = ({ value, onChange, disabled = false }: TagPickerProps) => {
  const full = value.length >= MAX_TAGS

  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((tag) => tag !== id) : [...value, id])

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="text-sm font-medium text-snow">
        Hva smaker du? <span className="text-pine-300/60">(velg gjerne flere)</span>
      </legend>
      <ul className="mt-3 flex flex-wrap gap-2">
        {TASTE_TAGS.map((tag) => {
          const selected = value.includes(tag.id)
          return (
            <li key={tag.id}>
              <button
                type="button"
                aria-pressed={selected}
                disabled={!selected && full}
                onClick={() => toggle(tag.id)}
                className={cn(
                  'h-9 rounded-full border px-3.5 text-sm font-medium transition active:scale-95 disabled:opacity-40',
                  selected
                    ? 'animate-pop border-gold-400 bg-gold-400 text-pine-950'
                    : 'border-white/10 bg-pine-900/60 text-snow hover:border-white/25',
                )}
              >
                {selected && (
                  <span aria-hidden="true" className="mr-1">
                    ✓
                  </span>
                )}
                {tag.label}
              </button>
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}
