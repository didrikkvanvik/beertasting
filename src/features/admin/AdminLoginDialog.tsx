import * as Dialog from '@radix-ui/react-dialog'
import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { ErrorText } from '../../components/Layout'
import { getSupabase } from '../../lib/supabase'

interface AdminLoginDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Current admin key on this device, if logged in. */
  adminKey: string | null
  onLogin: (key: string) => void
  onLogout: () => void
}

/**
 * Hidden admin login, opened by tapping the header three times. The password is
 * checked by the database (`admin_check`); the client never knows the real key.
 */
export const AdminLoginDialog = ({ open, onOpenChange, adminKey, onLogin, onLogout }: AdminLoginDialogProps) => (
  <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-pine-950/80 backdrop-blur-sm" />
      <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-sm -translate-y-1/2 rounded-3xl border border-white/10 bg-pine-800 p-6 shadow-2xl animate-rise focus:outline-none">
        {adminKey ? (
          <LoggedIn
            onLogout={() => {
              onLogout()
              onOpenChange(false)
            }}
          />
        ) : (
          <LoginForm
            onLogin={(key) => {
              onLogin(key)
              onOpenChange(false)
            }}
          />
        )}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
)

const LoginForm = ({ onLogin }: { onLogin: (key: string) => void }) => {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<Error | null>(null)
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const key = password.trim()
    if (!key) return
    setPending(true)
    setError(null)
    const { data, error: rpcError } = await getSupabase().rpc('admin_check', { p_key: key })
    setPending(false)
    if (rpcError) setError(new Error(rpcError.message))
    else if (data !== true) setError(new Error('Feil passord'))
    else onLogin(key)
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-4">
      <div>
        <p className="text-4xl" aria-hidden="true">
          🎅
        </p>
        <Dialog.Title className="mt-2 font-display text-2xl font-bold">Admin</Dialog.Title>
        <Dialog.Description className="mt-1 text-sm text-pine-300">
          Skriv inn admin-passordet for å styre kvelden.
        </Dialog.Description>
      </div>
      <label htmlFor="admin-password" className="sr-only">
        Passord
      </label>
      <input
        id="admin-password"
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="current-password"
        enterKeyHint="go"
        placeholder="Passord"
        aria-invalid={error !== null}
        className="h-12 rounded-2xl border border-white/10 bg-pine-950/60 px-4 text-snow placeholder:text-pine-300/60 focus:border-gold-500 focus:outline-none"
      />
      <ErrorText error={error} />
      <div className="flex gap-2">
        <Dialog.Close asChild>
          <Button variant="ghost">Avbryt</Button>
        </Dialog.Close>
        <Button type="submit" fullWidth disabled={!password.trim() || pending}>
          {pending ? 'Sjekker …' : 'Logg inn'}
        </Button>
      </div>
    </form>
  )
}

const LoggedIn = ({ onLogout }: { onLogout: () => void }) => (
  <div className="flex flex-col gap-4">
    <div>
      <Dialog.Title className="font-display text-2xl font-bold">Du er admin</Dialog.Title>
      <Dialog.Description className="mt-1 text-sm text-pine-300">
        Denne enheten er logget inn som admin.
      </Dialog.Description>
    </div>
    <div className="flex gap-2">
      <Dialog.Close asChild>
        <Button variant="ghost">Lukk</Button>
      </Dialog.Close>
      <Button variant="danger" fullWidth onClick={onLogout}>
        Logg ut som admin
      </Button>
    </div>
  </div>
)
