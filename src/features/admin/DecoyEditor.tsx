import { useState, type FormEvent } from 'react'
import type { AdminActions } from '../../api/mutations'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { ErrorText } from '../../components/Layout'
import type { Decoy } from '../../lib/types'

interface DecoyEditorProps {
  decoys: Decoy[]
  actions: AdminActions
}

const inputClass =
  'h-11 w-full min-w-0 rounded-xl border border-white/10 bg-pine-950/60 px-3 text-snow placeholder:text-pine-300/50 focus:border-gold-500 focus:outline-none'

/**
 * "Lure øl": extra beers that only show up as options in "Gjett ølen". They are
 * never tasted, rated or shown in the results.
 */
export const DecoyEditor = ({ decoys, actions }: DecoyEditorProps) => {
  const [editingId, setEditingId] = useState<string | null>(null)
  const sorted = [...decoys].sort((a, b) => a.name.localeCompare(b.name, 'en'))

  return (
    <Card aria-labelledby="decoy-editor-title">
      <h2 id="decoy-editor-title" className="text-base font-semibold">
        Lure øl <span className="text-pine-300">({decoys.length})</span>
      </h2>
      <p className="mt-1 text-sm text-pine-300">
        Vises bare som svaralternativ i «Gjett ølen», blandet alfabetisk med de ekte. Smakes ikke og telles ikke med i
        resultatene.
      </p>

      {sorted.length > 0 && (
        <ul className="mt-4 flex flex-col gap-2">
          {sorted.map((decoy) =>
            editingId === decoy.id ? (
              <li key={decoy.id}>
                <DecoyForm actions={actions} decoy={decoy} onDone={() => setEditingId(null)} />
              </li>
            ) : (
              <li key={decoy.id} className="flex items-center gap-2 rounded-xl bg-pine-950/50 p-2 pl-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold break-words">{decoy.name}</span>
                  {decoy.brewery && <span className="block text-xs text-pine-300">{decoy.brewery}</span>}
                </span>
                <Button variant="ghost" size="icon" className="size-9" aria-label={`Rediger ${decoy.name}`} onClick={() => setEditingId(decoy.id)}>
                  ✎
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Slett ${decoy.name}`}
                  className="size-9 hover:text-berry-400"
                  disabled={actions.deleteDecoy.isPending}
                  onClick={() => actions.deleteDecoy.mutate(decoy.id)}
                >
                  ✕
                </Button>
              </li>
            ),
          )}
        </ul>
      )}

      <ErrorText error={actions.deleteDecoy.error} />

      <div className="mt-4 border-t border-white/5 pt-4">
        <DecoyForm actions={actions} />
      </div>
    </Card>
  )
}

interface DecoyFormProps {
  actions: AdminActions
  decoy?: Decoy
  onDone?: () => void
}

const DecoyForm = ({ actions, decoy, onDone }: DecoyFormProps) => {
  const [name, setName] = useState(decoy?.name ?? '')
  const [brewery, setBrewery] = useState(decoy?.brewery ?? '')
  const idPrefix = `decoy-${decoy?.id ?? 'new'}`

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim()) return
    actions.upsertDecoy.mutate(
      { id: decoy?.id, name: name.trim(), brewery: brewery.trim() },
      {
        onSuccess: () => {
          if (!decoy) {
            setName('')
            setBrewery('')
          }
          onDone?.()
        },
      },
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2" aria-label={decoy ? `Rediger ${decoy.name}` : 'Legg til lure øl'}>
      <div className="grid grid-cols-2 gap-2">
        <label className="sr-only" htmlFor={`${idPrefix}-name`}>
          Navn
        </label>
        <input
          id={`${idPrefix}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Navn *"
          maxLength={80}
          required
          className={inputClass}
        />
        <label className="sr-only" htmlFor={`${idPrefix}-brewery`}>
          Bryggeri
        </label>
        <input
          id={`${idPrefix}-brewery`}
          value={brewery}
          onChange={(event) => setBrewery(event.target.value)}
          placeholder="Bryggeri"
          maxLength={80}
          className={inputClass}
        />
      </div>
      <ErrorText error={actions.upsertDecoy.error} />
      <div className="flex gap-2">
        <Button type="submit" variant={decoy ? 'primary' : 'secondary'} fullWidth disabled={!name.trim() || actions.upsertDecoy.isPending}>
          {decoy ? 'Lagre' : '+ Legg til lure øl'}
        </Button>
        {decoy && (
          <Button variant="ghost" onClick={onDone}>
            Avbryt
          </Button>
        )}
      </div>
    </form>
  )
}
