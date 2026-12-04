import type { TastingData } from '../../api/queries'
import { Button } from '../../components/Button'
import { ResultsView } from '../results/ResultsView'
import { JoinScreen } from './JoinScreen'
import { LobbyScreen } from './LobbyScreen'
import { TastingScreen } from './TastingScreen'

interface ParticipantViewProps {
  data: TastingData
  participantId: string | null
  onParticipantChange: (participantId: string | null) => void
}

/** Everything a guest sees, driven by the session status the admin controls. */
export const ParticipantView = ({ data, participantId, onParticipantChange }: ParticipantViewProps) => {
  // If the admin removed us or reset the evening, the stored id no longer exists.
  const me = data.participants.find((participant) => participant.id === participantId)

  if (!me) {
    if (data.session.status === 'results') return <ResultsView data={data} />
    return <JoinScreen onJoined={onParticipantChange} />
  }

  return (
    <>
      {data.session.status === 'lobby' && <LobbyScreen data={data} me={me} />}
      {data.session.status === 'tasting' && <TastingScreen data={data} me={me} />}
      {data.session.status === 'results' && <ResultsView data={data} participantId={me.id} />}

      {data.session.status === 'lobby' && (
        <Button variant="ghost" size="sm" className="self-center" onClick={() => onParticipantChange(null)}>
          Ikke {me.name}? Bli med på nytt
        </Button>
      )}
    </>
  )
}
