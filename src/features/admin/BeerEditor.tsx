import { useState, type FormEvent } from 'react'
import type { AdminActions } from '../../api/mutations'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { ErrorText } from '../../components/Layout'
import { beerPhotoUrl } from '../../lib/beerPhoto'
import { ZoomablePhoto } from '../../components/ZoomablePhoto'
import { cn } from '../../lib/cn'
import { beerMeta } from '../../lib/format'
import { BEER_PHOTO } from '../../lib/photos'
import type { Beer } from '../../lib/types'
import { usePhoto } from '../../lib/usePhoto'

interface BeerEditorProps {
  beers: Beer[]
  actions: AdminActions
  /**
   * Beers up to and including this position can't be moved or deleted: they have been
   * (or are being) tasted, and moving them would renumber «Øl #N» or end the tasting.
   * 0 in the lobby, the current beer's position during tasting.
   */
  lockedThrough?: number
}

/** Add, edit, reorder and delete the evening's beers. */
export const BeerEditor = ({ beers, actions, lockedThrough = 0 }: BeerEditorProps) => {
  const [editingId, setEditingId] = useState<string | null>(null)
  const error = actions.deleteBeer.error ?? actions.moveBeer.error

  return (
    <Card aria-labelledby="beer-editor-title">
      <h2 id="beer-editor-title" className="text-base font-semibold">
        Kveldens øl <span className="text-pine-300">({beers.length})</span>
      </h2>
      <p className="mt-1 text-sm text-pine-300">
        {lockedThrough > 0
          ? 'Smakte øl og ølen i glasset nå er låst. Du kan fortsatt rette navn og legge til øl.'
          : 'Rekkefølgen her er serveringsrekkefølgen.'}
      </p>

      {beers.length > 0 && (
        <ol className="mt-4 flex flex-col gap-2">
          {beers.map((beer, index) =>
            editingId === beer.id ? (
              <li key={beer.id}>
                <BeerForm actions={actions} beer={beer} onDone={() => setEditingId(null)} />
              </li>
            ) : (
              <li key={beer.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-pine-950/50 p-2 pl-3">
                <span className="w-5 text-center font-display font-semibold text-gold-400">{beer.position}</span>
                {beer.photo_path && (
                  <ZoomablePhoto
                    src={beerPhotoUrl(beer.photo_path)}
                    alt={`Bilde av ${beer.name}`}
                    className="shrink-0 rounded-lg"
                    imgClassName="size-11 rounded-lg bg-pine-900 object-cover"
                  />
                )}
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block font-semibold break-words">{beer.name}</span>
                  {beerMeta(beer) && <span className="block text-xs text-pine-300">{beerMeta(beer)}</span>}
                  {beer.description && <span className="mt-0.5 line-clamp-2 block text-xs text-snow/70">{beer.description}</span>}
                </span>
                <span className="ml-auto flex">
                <Button
                  variant="ghost"
                  size="icon" className="size-9"
                  aria-label={`Flytt ${beer.name} opp`}
                  disabled={index === 0 || beer.position <= lockedThrough + 1 || actions.moveBeer.isPending}
                  onClick={() => actions.moveBeer.mutate({ id: beer.id, direction: -1 })}
                >
                  ↑
                </Button>
                <Button
                  variant="ghost"
                  size="icon" className="size-9"
                  aria-label={`Flytt ${beer.name} ned`}
                  disabled={index === beers.length - 1 || beer.position <= lockedThrough || actions.moveBeer.isPending}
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
                  disabled={beer.position <= lockedThrough}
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

      <div className="mt-5 border-t border-white/5 pt-4">
        <h3 className="mb-3 text-sm font-semibold">Legg til øl</h3>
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
  const [description, setDescription] = useState(beer?.description ?? '')
  const photo = usePhoto(BEER_PHOTO)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const idPrefix = beer?.id ?? 'new'
  const shownPhoto = photo.previewUrl ?? (!photoRemoved && beer?.photo_path ? beerPhotoUrl(beer.photo_path) : null)

  const parsedAbv = abv.trim() === '' ? null : Number(abv.replace(',', '.'))
  const abvInvalid = parsedAbv !== null && (Number.isNaN(parsedAbv) || parsedAbv < 0 || parsedAbv > 99)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim() || abvInvalid || photo.isProcessing) return
    // A new photo replaces the old one; "Fjern" removes it; otherwise the photo is left alone.
    const photoChange = photo.photo ?? (photoRemoved ? null : undefined)
    actions.upsertBeer.mutate(
      { id: beer?.id, name: name.trim(), brewery, style, abv: parsedAbv, description, photo: photoChange },
      {
        onSuccess: () => {
          if (!beer) {
            setName('')
            setBrewery('')
            setStyle('')
            setAbv('')
            setDescription('')
            photo.clear()
            setPhotoRemoved(false)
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
      <label className="sr-only" htmlFor={`${idPrefix}-description`}>
        Beskrivelse
      </label>
      <textarea
        id={`${idPrefix}-description`}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="Beskrivelse (valgfritt). Vises når ølen avsløres."
        maxLength={300}
        rows={2}
        className={cn(inputClass, 'h-auto resize-none py-2.5')}
      />
      <div className="flex items-center gap-3">
        {shownPhoto ? (
          <img src={shownPhoto} alt="Bilde av ølen" className="size-16 shrink-0 rounded-xl bg-pine-900 object-cover" />
        ) : (
          <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-white/15 text-2xl text-pine-300/60">
            🍺
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <label
            htmlFor={`${idPrefix}-photo`}
            className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-white/10 px-3 text-sm font-medium text-snow hover:bg-white/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold-400"
          >
            {photo.isProcessing ? 'Behandler …' : shownPhoto ? 'Bytt bilde' : 'Legg til bilde'}
            <input
              id={`${idPrefix}-photo`}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) {
                  setPhotoRemoved(false)
                  void photo.pick(file)
                }
              }}
            />
          </label>
          {shownPhoto && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                photo.clear()
                setPhotoRemoved(true)
              }}
            >
              Fjern
            </Button>
          )}
          <span className="w-full text-xs text-pine-300">Valgfritt. Vises når ølen avsløres.</span>
        </div>
      </div>
      <ErrorText error={photo.error} />
      <ErrorText error={actions.upsertBeer.error} />
      <div className="flex gap-2">
        <Button
          type="submit"
          variant={beer ? 'primary' : 'secondary'}
          fullWidth
          disabled={!name.trim() || abvInvalid || photo.isProcessing || actions.upsertBeer.isPending}
        >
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
