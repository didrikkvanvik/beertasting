import { useState, type FormEvent } from 'react'
import type { AdminActions } from '../../api/mutations'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { ErrorText } from '../../components/Layout'
import { beerMeta } from '../../lib/format'
import type { Beer } from '../../lib/types'

interface BeerEditorProps {
  beers: Beer[]
  actions: AdminActions
}

/** Add, edit, reorder and delete the evening's beers. */
export const BeerEditor = ({ beers, actions }: BeerEditorProps) => {
  const [editingId, setEditingId] = useState<string | null>(null)
  const error = actions.deleteBeer.error ?? actions.moveBeer.error

  return (
    <Card aria-labelledby="beer-editor-title">
      <h2 id="beer-editor-title" className="font-display text-xl font-bold">
        Kveldens øl <span className="text-pine-300">({beers.length})</span>
      </h2>
      <p className="mt-1 text-sm text-pine-300">Rekkefølgen her er serveringsrekkefølgen.</p>

      {beers.length > 0 && (
        <ol className="mt-4 flex flex-col gap-2">
          {beers.map((beer, index) =>
            editingId === beer.id ? (
              <li key={beer.id}>
                <BeerForm actions={actions} beer={beer} onDone={() => setEditingId(null)} />
              </li>
            ) : (
              <li key={beer.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl bg-pine-950/50 p-2 pl-3">
                <span className="w-5 text-center font-display font-black text-gold-400">{beer.position}</span>
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block font-semibold break-words">{beer.name}</span>
                  {beerMeta(beer) && <span className="block text-xs text-pine-300">{beerMeta(beer)}</span>}
                </span>
                <span className="ml-auto flex">
                <Button
                  variant="ghost"
                  size="icon" className="size-9"
                  aria-label={`Flytt ${beer.name} opp`}
                  disabled={index === 0 || actions.moveBeer.isPending}
                  onClick={() => actions.moveBeer.mutate({ id: beer.id, direction: -1 })}
                >
                  ↑
                </Button>
                <Button
                  variant="ghost"
                  size="icon" className="size-9"
                  aria-label={`Flytt ${beer.name} ned`}
                  disabled={index === beers.length - 1 || actions.moveBeer.isPending}
                  onClick={() => actions.moveBeer.mutate({ id: beer.id, direction: 1 })}
                >
                  ↓
                </Button>
                <Button variant="ghost" size="icon" className="size-9" aria-label={`Rediger ${beer.name}`} onClick={() => setEditingId(beer.id)}>
                  ✎
                </Button>
                <Button
                  variant="ghost"
                  size="icon" aria-label={`Slett ${beer.name}`}
                  className="size-9 hover:text-berry-400"
                  onClick={() => {
                    if (window.confirm(`Slette «${beer.name}»? Eventuelle terningkast for den slettes også.`)) {
                      actions.deleteBeer.mutate(beer.id)
                    }
                  }}
                >
                  ✕
                </Button>
                </span>
              </li>
            ),
          )}
        </ol>
      )}

      <ErrorText error={error} />

      <div className="mt-4 border-t border-white/5 pt-4">
        <BeerForm actions={actions} />
      </div>
    </Card>
  )
}

interface BeerFormProps {
  actions: AdminActions
  beer?: Beer
  onDone?: () => void
}

const inputClass =
  'h-11 w-full rounded-xl border border-white/10 bg-pine-950/60 px-3 text-snow placeholder:text-pine-300/50 focus:border-gold-500 focus:outline-none'

const BeerForm = ({ actions, beer, onDone }: BeerFormProps) => {
  const [name, setName] = useState(beer?.name ?? '')
  const [brewery, setBrewery] = useState(beer?.brewery ?? '')
  const [style, setStyle] = useState(beer?.style ?? '')
  const [abv, setAbv] = useState(beer?.abv?.toString().replace('.', ',') ?? '')
  const idPrefix = beer?.id ?? 'new'

  const parsedAbv = abv.trim() === '' ? null : Number(abv.replace(',', '.'))
  const abvInvalid = parsedAbv !== null && (Number.isNaN(parsedAbv) || parsedAbv < 0 || parsedAbv > 99)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim() || abvInvalid) return
    actions.upsertBeer.mutate(
      { id: beer?.id, name: name.trim(), brewery, style, abv: parsedAbv },
      {
        onSuccess: () => {
          if (!beer) {
            setName('')
            setBrewery('')
            setStyle('')
            setAbv('')
          }
          onDone?.()
        },
      },
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2" aria-label={beer ? `Rediger ${beer.name}` : 'Legg til øl'}>
      <label className="sr-only" htmlFor={`${idPrefix}-name`}>
        Navn
      </label>
      <input
        id={`${idPrefix}-name`}
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Navn på ølen *"
        maxLength={80}
        required
        className={inputClass}
      />
      <div className="grid grid-cols-[1fr_1fr_5rem] gap-2">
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
        <label className="sr-only" htmlFor={`${idPrefix}-style`}>
          Stil
        </label>
        <input
          id={`${idPrefix}-style`}
          value={style}
          onChange={(event) => setStyle(event.target.value)}
          placeholder="Stil"
          maxLength={60}
          className={inputClass}
        />
        <label className="sr-only" htmlFor={`${idPrefix}-abv`}>
          Alkoholprosent
        </label>
        <input
          id={`${idPrefix}-abv`}
          value={abv}
          onChange={(event) => setAbv(event.target.value)}
          placeholder="% alk"
          inputMode="decimal"
          aria-invalid={abvInvalid}
          className={inputClass}
        />
      </div>
      <ErrorText error={actions.upsertBeer.error} />
      <div className="flex gap-2">
        <Button type="submit" variant={beer ? 'primary' : 'secondary'} fullWidth disabled={!name.trim() || abvInvalid || actions.upsertBeer.isPending}>
          {beer ? 'Lagre' : '+ Legg til øl'}
        </Button>
        {beer && (
          <Button variant="ghost" onClick={onDone}>
            Avbryt
          </Button>
        )}
      </div>
    </form>
  )
}
