import { useState } from 'react'
import { useAdminActions } from '../../api/mutations'
import { useAdminCheckQuery, type TastingData } from '../../api/queries'
import { Button } from '../../components/Button'
import { CenteredMessage } from '../../components/Layout'
import { cn } from '../../lib/cn'
import { ParticipantView } from '../participant/ParticipantView'
import { ResultsView } from '../results/ResultsView'
import { RouletteOverlay } from '../roulette/RouletteOverlay'
import { AdminLobby, AdminResults, AdminTasting, DangerZone, RouletteControls } from './AdminPanels'
import { BeerPage } from './BeerPage'
import { RatingsOverviewCard } from './RatingsOverviewCard'
import { RatingsOverviewPage } from './RatingsOverviewPage'
import { useHashPage } from '../../lib/useHashPage'

interface AdminViewProps {
  data: TastingData
  adminKey: string
  onLogout: () => void
  participantId: string | null
  onParticipantChange: (participantId: string | null) => void
}

type Tab = 'control' | 'beers' | 'taste'

/** The host's view: control panel plus an optional tab to take part yourself. */
export const AdminView = ({ data, adminKey, onLogout, participantId, onParticipantChange }: AdminViewProps) => {
  const check = useAdminCheckQuery(adminKey)
  const actions = useAdminActions(adminKey)
  const [tab, setTab] = useState<Tab>('control')
  const [ratingsOpen, setRatingsOpen] = useHashPage('vurderinger')

  if (check.isPending) return <CenteredMessage title="Sjekker admin-passord …" />
  if (check.data !== true) {
    return (
      <CenteredMessage title="Feil admin-passord">
        <p>Passordet som er lagret på denne enheten stemmer ikke lenger med databasen.</p>
        <Button variant="secondary" className="mt-4" onClick={onLogout}>
          Logg ut og prøv igjen
        </Button>
      </CenteredMessage>
    )
  }

  const roulette = (
    <RouletteOverlay
      data={data}
      meId={participantId}
      controls={(state) => <RouletteControls state={state} actions={actions} />}
    />
  )

  if (ratingsOpen) {
    return (
      <>
        {roulette}
        <RatingsOverviewPage data={data} actions={actions} onBack={() => setRatingsOpen(false)} />
      </>
    )
  }

  return (
    <>
      {roulette}
      <div role="tablist" aria-label="Adminvisning" className="grid grid-cols-3 gap-1 rounded-xl bg-pine-950/60 p-1">
        <TabButton id="control" active={tab === 'control'} onSelect={setTab}>
          Styring
        </TabButton>
        <TabButton id="beers" active={tab === 'beers'} onSelect={setTab}>
          Øl
        </TabButton>
        <TabButton id="taste" active={tab === 'taste'} onSelect={setTab}>
          Smak selv
        </TabButton>
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="flex flex-col gap-4">
        {tab === 'beers' ? (
          <BeerPage data={data} actions={actions} />
        ) : tab === 'taste' ? (
          <ParticipantView data={data} participantId={participantId} onParticipantChange={onParticipantChange} showRoulette={false} canGuess={false} />
        ) : (
          <>
            {data.session.status === 'lobby' && <AdminLobby data={data} actions={actions} onOpenBeers={() => setTab('beers')} />}
            {data.session.status === 'tasting' && <AdminTasting data={data} actions={actions} adminParticipantId={participantId} />}
            {data.session.status !== 'lobby' && <RatingsOverviewCard data={data} onOpen={() => setRatingsOpen(true)} />}
            {data.session.status === 'results' && (
              <>
                <AdminResults data={data} actions={actions} />
                <ResultsView data={data} />
              </>
            )}
            <DangerZone data={data} actions={actions} onLogout={onLogout} />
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
      active ? 'bg-pine-700 text-snow' : 'text-pine-300 hover:text-snow',
    )}
  >
    {children}
  </button>
)
