import { useState } from 'react'
import { cn } from '../lib/cn'
import { MAX_TAGS, TASTE_TAGS, tagLabel, type TasteTag } from '../lib/tags'

export type TagPickerVariant = 'scroll' | 'collapsed' | 'suggested'

interface TagPickerProps {
  value: readonly string[]
  onChange: (tags: string[]) => void
  disabled?: boolean
  variant?: TagPickerVariant
}

const SUGGESTED = 5

interface ChipProps {
  tag: TasteTag
  selected: boolean
  disabled: boolean
  onToggle: (id: string) => void
}

const Chip = ({ tag, selected, disabled, onToggle }: ChipProps) => (
  <button
    type="button"
    aria-pressed={selected}
    disabled={disabled}
    onClick={() => onToggle(tag.id)}
    className={cn(
      'h-8 shrink-0 snap-start rounded-full border px-3 text-[13px] font-medium whitespace-nowrap transition active:scale-95 disabled:opacity-40',
      selected
        ? 'animate-pop border-gold-400 bg-gold-400 text-pine-950'
        : 'border-white/10 bg-pine-900/60 text-snow hover:border-white/25',
    )}
  >
    {tag.label}
  </button>
)

/**
 * Multi-select tasting-note tags as toggle buttons (`aria-pressed`), in a
 * compact layout. At {@link MAX_TAGS} the unselected ones are disabled.
 */
export const TagPicker = ({ value, onChange, disabled = false, variant = 'scroll' }: TagPickerProps) => {
  const [open, setOpen] = useState(false)
  // Saved tags first, so they are visible without scrolling. Fixed on mount so
  // chips don't jump around while you tap.
  const [scrollOrder] = useState(() =>
    [...TASTE_TAGS].sort((a, b) => Number(value.includes(b.id)) - Number(value.includes(a.id))),
  )
  const full = value.length >= MAX_TAGS
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((tag) => tag !== id) : [...value, id])
  const chip = (tag: TasteTag) => (
    <Chip key={tag.id} tag={tag} selected={value.includes(tag.id)} disabled={!value.includes(tag.id) && full} onToggle={toggle} />
  )
  const legend = (
    <legend className="text-sm font-medium text-pine-300">
      Stikkord <span className="text-pine-300/60">(valgfritt)</span>
    </legend>
  )

  if (variant === 'scroll') {
    return (
      <fieldset disabled={disabled} className="min-w-0">
        {legend}
        <div className="-mx-5 mt-2 mask-r-from-80%">
          <div className="flex snap-x scroll-px-5 gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {scrollOrder.map(chip)}
          </div>
        </div>
      </fieldset>
    )
  }

  if (variant === 'collapsed') {
    return (
      <fieldset disabled={disabled} className="min-w-0">
        {legend}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {!open &&
            value.map((id) => chip({ id, label: tagLabel(id) }))}
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((current) => !current)}
            className="h-8 rounded-full border border-dashed border-gold-400/50 px-3 text-[13px] font-medium text-gold-300 hover:border-gold-400"
          >
            {open ? 'Ferdig' : value.length ? '+ Endre' : '+ Legg til stikkord'}
          </button>
        </div>
        {open && <div className="mt-2 flex animate-rise flex-wrap gap-1.5">{TASTE_TAGS.map(chip)}</div>}
      </fieldset>
    )
  }

  // 'suggested': the first few christmas tags, the rest behind "Flere".
  const visible = open ? TASTE_TAGS : TASTE_TAGS.filter((tag, index) => index < SUGGESTED || value.includes(tag.id))
  return (
    <fieldset disabled={disabled} className="min-w-0">
      {legend}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {visible.map(chip)}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className="h-8 rounded-full px-2.5 text-[13px] font-medium text-gold-300 underline-offset-4 hover:underline"
        >
          {open ? 'Færre' : `Flere (${TASTE_TAGS.length - visible.length})`}
        </button>
      </div>
    </fieldset>
  )
}
