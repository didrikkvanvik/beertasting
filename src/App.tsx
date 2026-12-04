import { useRealtimeSync, useTastingData } from './api/queries'
import { CenteredMessage, Layout } from './components/Layout'
import { AdminView } from './features/admin/AdminView'
import { ParticipantView } from './features/participant/ParticipantView'
import { useParticipantId } from './lib/participantStorage'

/** Reads `?admin=<key>` once; the key is verified server-side. */
const adminKey = new URLSearchParams(window.location.search).get('admin')

/** Root: loads shared state, keeps it live, and picks the admin or guest view. */
export const App = () => {
  useRealtimeSync()
  const data = useTastingData()
  const [participantId, setParticipantId] = useParticipantId()
  const me = data.status === 'ready' ? data.participants.find((p) => p.id === participantId) : undefined

  return (
    <Layout
      aside={
        adminKey ? (
          <span className="rounded-full bg-berry-500/20 px-3 py-1 text-xs font-semibold text-berry-400">Admin</span>
        ) : me ? (
          <span className="max-w-[40%] truncate rounded-full bg-white/8 px-3 py-1 text-sm">{me.name}</span>
        ) : null
      }
    >
      {data.status === 'loading' && <CenteredMessage title="Henter juleølet …" />}
      {data.status === 'error' && (
        <CenteredMessage title="Får ikke kontakt">
          <p>{data.error.message}</p>
          <p className="mt-2">Sjekk nettet. Appen prøver igjen automatisk.</p>
        </CenteredMessage>
      )}
      {data.status === 'ready' &&
        (adminKey ? (
          <AdminView
            data={data}
            adminKey={adminKey}
            participantId={participantId}
            onParticipantChange={setParticipantId}
          />
        ) : (
          <ParticipantView data={data} participantId={participantId} onParticipantChange={setParticipantId} />
        ))}
    </Layout>
  )
}
