import { useEffect, useState } from 'react'
import { BellIcon } from '../../components/BellIcon'
import { latestNudge } from '../../lib/nudges'
import type { Beer, Nudge } from '../../lib/types'

const DISMISSED_KEY = 'juleol.nudgeDismissed'

interface NudgeBannerProps {
  nudges: readonly Nudge[]
  participantId: string
  beer: Beer
  rated: boolean
  noted: boolean
}

/**
 * The admin's reminder, dropping in from the top with a ringing bell and a short
 * vibration. Goes away when tapped or once the guest has filled everything in.
 */
export const NudgeBanner = ({ nudges, participantId, beer, rated, noted }: NudgeBannerProps) => {
  const [dismissed, setDismissed] = useState<string | null>(() => window.localStorage.getItem(DISMISSED_KEY))
  const nudge = latestNudge(nudges, participantId, beer.id)
  const visible = nudge !== undefined && nudge.id !== dismissed && !(rated && noted)

  useEffect(() => {
    if (visible && 'vibrate' in navigator) navigator.vibrate([120, 60, 120])
  }, [visible, nudge?.id])

  if (!visible) return null

  const dismiss = () => {
    window.localStorage.setItem(DISMISSED_KEY, nudge.id)
    setDismissed(nudge.id)
  }

  return (
    <div className="fixed inset-x-3 top-3 z-50 mx-auto max-w-md animate-nudge-in" role="alert">
      <div className="flex items-center gap-3 rounded-2xl border border-gold-400/60 bg-pine-800/95 p-4 shadow-2xl shadow-black/50 backdrop-blur">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold-400 text-pine-950">
          <BellIcon className="size-6 origin-top animate-ring" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-tight font-semibold">
            {rated ? 'Noen ord om ølen?' : 'Gjengen venter på deg!'}
          </p>
          <p className="mt-0.5 text-sm text-pine-300">
            {rated
              ? 'Legg til en beskrivelse eller et par stikkord før vi går videre.'
              : `Gi terningkast på øl ${beer.position} før vi går videre.`}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="h-9 shrink-0 rounded-full bg-white/8 px-3 text-sm font-medium text-snow hover:bg-white/15"
        >
          OK
        </button>
      </div>
    </div>
  )
}
