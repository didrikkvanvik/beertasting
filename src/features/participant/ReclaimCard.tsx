import { useState } from 'react'
import { Avatar } from '../../components/Avatar'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import type { Participant } from '../../lib/types'

interface ReclaimCardProps {
  participants: readonly Participant[]
  onPick: (participantId: string) => void
}

/**
 * "Allerede med?": a guest whose phone forgot them (another browser, an in-app
 * browser from a chat link, cleared storage) taps their own face and gets their
 * ratings back, instead of joining a second time.
 */
export const ReclaimCard = ({ participants, onPick }: ReclaimCardProps) => {
  const [candidate, setCandidate] = useState<Participant | null>(null)

  return (
    <details className="rounded-xl border border-white/8 bg-pine-950/40 p-4">
      <summary className="cursor-pointer text-center text-sm font-medium text-pine-300">
        Allerede med? Trykk på deg selv
      </summary>
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {participants.map((participant) => (
          <li key={participant.id}>
            <button
              type="button"
              onClick={() => setCandidate(participant)}
              className="flex w-full items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-left text-sm hover:bg-white/10"
            >
              <Avatar participant={participant} size="sm" />
              <span className="min-w-0 flex-1 truncate">{participant.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={candidate !== null}
        onOpenChange={(open) => !open && setCandidate(null)}
        title={`Er du ${candidate?.name ?? ''}?`}
        description="Da fortsetter du med terningkastene og gjetningene dine på denne mobilen."
        confirmLabel="Ja, det er meg"
        cancelLabel="Nei"
        onConfirm={() => candidate && onPick(candidate.id)}
      />
    </details>
  )
}
