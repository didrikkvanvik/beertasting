import { useId, type ChangeEvent } from 'react'
import { cn } from '../lib/cn'

interface PhotoPickerProps {
  /** URL of the current photo (object URL or public URL), if any. */
  previewUrl: string | null
  onPick: (file: File) => void
  label: string
  busy?: boolean
  className?: string
}

/**
 * Round button that opens the front camera on phones (`capture="user"`), or a file
 * picker on desktop. Built on a native file input so it is keyboard accessible.
 */
export const PhotoPicker = ({ previewUrl, onPick, label, busy = false, className }: PhotoPickerProps) => {
  const id = useId()

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) onPick(file)
    // Allow picking the same file again after a retake.
    event.target.value = ''
  }

  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      <label
        htmlFor={id}
        className={cn(
          'relative grid size-28 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-gold-500/50 bg-pine-950/40 transition hover:border-gold-400',
          'has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-gold-400',
          previewUrl && 'border-solid border-gold-500/70',
          busy && 'animate-pulse',
        )}
      >
        <input
          id={id}
          type="file"
          accept="image/*"
          capture="user"
          onChange={handleChange}
          disabled={busy}
          className="sr-only"
        />
        {previewUrl ? (
          <img src={previewUrl} alt="Ditt bilde" className="size-full object-cover" />
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-8 fill-none stroke-gold-400" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.6l1.4-2h7l1.4 2h1.6A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
        )}
        <span className="sr-only">{label}</span>
      </label>
      <span aria-hidden="true" className="text-sm text-pine-300">
        {label}
      </span>
    </div>
  )
}
