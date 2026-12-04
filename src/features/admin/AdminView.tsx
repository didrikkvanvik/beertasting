import { useState } from 'react'
import { useAdminActions } from '../../api/mutations'
import { useAdminCheckQuery, type TastingData } from '../../api/queries'
import { CenteredMessage } from '../../components/Layout'
import { cn } from '../../lib/cn'
import { ParticipantView } from '../participant/ParticipantView'
import { ResultsView } from '../results/ResultsView'
import { AdminLobby, AdminResults, AdminTasting, DangerZone } from './AdminPanels'

interface AdminViewProps {
  data: TastingData
  adminKey: string
  participantId: string | null
  onParticipantChange: (participantId: string | null) => void
}

type Tab = 'control' | 'taste'

/** The host's view: control panel plus an optional tab to take part yourself. */
export const AdminView = ({ data, adminKey, participantId, onParticipantChange }: AdminViewProps) => {
  const check = useAdminCheckQuery(adminKey)
  const actions = useAdminActions(adminKey)
  const [tab, setTab] = useState<Tab>('control')

  if (check.isPending) return <CenteredMessage title="Sjekker admin-nøkkel …" />
  if (check.data !== true) {
    return (
      <CenteredMessage title="Feil admin-nøkkel">
        Sjekk at lenken slutter med <code className="text-gold-300">?admin=</code> og nøkkelen du la inn i databasen.
      </CenteredMessage>
    )
  }

  return (
    <>
      <div role="tablist" aria-label="Adminvisning" className="grid grid-cols-2 gap-1 rounded-2xl bg-pine-950/60 p-1">
        <TabButton id="control" active={tab === 'control'} onSelect={setTab}>
          🎛️ Styring
        </TabButton>
        <TabButton id="taste" active={tab === 'taste'} onSelect={setTab}>
          🍺 Smak selv
        </TabButton>
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="flex flex-col gap-4">
        {tab === 'taste' ? (
          <ParticipantView data={data} participantId={participantId} onParticipantChange={onParticipantChange} />
        ) : (
          <>
            {data.session.status === 'lobby' && <AdminLobby data={data} actions={actions} />}
            {data.session.status === 'tasting' && <AdminTasting data={data} actions={actions} />}
            {data.session.status === 'results' && (
              <>
                <AdminResults data={data} actions={actions} />
                <ResultsView data={data} />
              </>
            )}
            <DangerZone data={data} actions={actions} />
          </>
        )}
      </div>
    </>
  )
}

interface TabButtonProps {
  id: Tab
  active: boolean
  onSelect: (tab: Tab) => void
  children: string
}

const TabButton = ({ id, active, onSelect, children }: TabButtonProps) => (
  <button
    type="button"
    role="tab"
    id={`tab-${id}`}
    aria-selected={active}
    aria-controls={`panel-${id}`}
    onClick={() => onSelect(id)}
    className={cn(
      'h-10 rounded-xl text-sm font-semibold transition',
      active ? 'bg-pine-700 text-snow shadow' : 'text-pine-300 hover:text-snow',
    )}
  >
    {children}
  </button>
)
