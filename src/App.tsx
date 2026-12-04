import { useCallback, useState } from 'react'
import { useRealtimeSync, useTastingData } from './api/queries'
import { Avatar } from './components/Avatar'
import { CenteredMessage, Layout } from './components/Layout'
import { AdminLoginDialog } from './features/admin/AdminLoginDialog'
import { AdminView } from './features/admin/AdminView'
import { ParticipantView } from './features/participant/ParticipantView'
import { adoptAdminKeyFromUrl, useAdminKey, useParticipantId } from './lib/storage'
import { useTripleTap } from './lib/useTripleTap'

// Old-style `?admin=<key>` links still work: the key is stored and stripped from the URL.
adoptAdminKeyFromUrl()

/** Root: loads shared state, keeps it live, and picks the admin or guest view. */
export const App = () => {
  useRealtimeSync()
  const data = useTastingData()
  const [participantId, setParticipantId] = useParticipantId()
  const [adminKey, setAdminKey] = useAdminKey()
  const [loginOpen, setLoginOpen] = useState(false)
  const openLogin = useCallback(() => setLoginOpen(true), [])
  // Shared counter: three taps on the title or the name chip open the admin login.
  const handleSecretTap = useTripleTap(openLogin)
  const logout = useCallback(() => setAdminKey(null), [setAdminKey])

  const me = data.status === 'ready' ? data.participants.find((p) => p.id === participantId) : undefined

  return (
    <Layout
      onTitleClick={handleSecretTap}
      aside={
        adminKey ? (
          <button
            type="button"
            onClick={handleSecretTap}
            className="rounded-full bg-berry-500/20 px-3 py-1 text-xs font-semibold text-berry-400 select-none"
          >
            Admin
          </button>
        ) : me ? (
          <button
            type="button"
            onClick={handleSecretTap}
            className="flex max-w-[45vw] items-center gap-2 rounded-full bg-white/8 py-1 pr-3 pl-1 text-sm select-none"
          >
            <Avatar participant={me} size="xs" />
            <span className="truncate">{me.name}</span>
          </button>
        ) : null
      }
    >
      <AdminLoginDialog
        open={loginOpen}
        onOpenChange={setLoginOpen}
        adminKey={adminKey}
        onLogin={setAdminKey}
        onLogout={logout}
      />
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
            onLogout={logout}
            participantId={participantId}
            onParticipantChange={setParticipantId}
          />
        ) : (
          <ParticipantView data={data} participantId={participantId} onParticipantChange={setParticipantId} />
        ))}
    </Layout>
  )
}
