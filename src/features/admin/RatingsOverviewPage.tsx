import { useId, useState } from 'react'
import type { AdminActions } from '../../api/mutations'
import type { TastingData } from '../../api/queries'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { Card, Eyebrow } from '../../components/Card'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { DiceRating } from '../../components/DiceRating'
import { Die } from '../../components/Die'
import { ErrorText } from '../../components/Layout'
import { TagPicker } from '../../components/TagPicker'
import { formatScore } from '../../lib/format'
import { buildRatingsOverview, type BeerOverview, type OverviewRow } from '../../lib/ratingsOverview'
import { ratingTags, tagLabel } from '../../lib/tags'
import type { Participant, Rating } from '../../lib/types'

/** Same cap as the guests' form and the database. */
const COMMENT_MAX = 280

interface RatingsOverviewPageProps {
  data: TastingData
  actions: AdminActions
  onBack: () => void
}

/**
 * The host's full view of every score, description and tag so far, per beer,
 * with the option to fix any guest's rating (also after reveal).
 */
export const RatingsOverviewPage = ({ data, actions, onBack }: RatingsOverviewPageProps) => {
  const [participantId, setParticipantId] = useState<string | null>(null)
  /** `${participantId}:${beerId}` of the row being edited; one at a time. */
  const [editing, setEditing] = useState<string | null>(null)
  const filterId = useId()

  const edit = (key: string | null) => {
    // Errors from the previous editor shouldn't show up in the next one.
    actions.setRating.reset()
    actions.deleteRating.reset()
    setEditing(key)
  }

  const overview = buildRatingsOverview(data.beers, data.participants, data.ratings, data.session, participantId)
  const totalRatings = data.ratings.length

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <Button variant="ghost" size="sm" className="self-start" onClick={onBack}>
          <span aria-hidden="true">←</span> Tilbake til styring
        </Button>
        <div>
          <Eyebrow>Styring</Eyebrow>
          <h1 className="mt-1 font-display text-3xl font-semibold">Vurderinger</h1>
          <p className="mt-1 text-sm text-pine-300">
            {totalRatings} {totalRatings === 1 ? 'vurdering' : 'vurderinger'} fra {data.participants.length}{' '}
            {data.participants.length === 1 ? 'gjest' : 'gjester'}. Trykk «Endre» for å rette opp feil.
          </p>
        </div>
      </div>

      {data.participants.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={filterId} className="text-sm font-medium text-pine-300">
            Vis gjest
          </label>
          <select
            id={filterId}
            value={participantId ?? ''}
            onChange={(event) => {
              setParticipantId(event.target.value || null)
              edit(null)
            }}
            className="h-11 rounded-xl border border-white/10 bg-pine-950/60 px-3 text-snow focus:border-gold-500 focus:outline-none"
          >
            <option value="">Alle gjester</option>
            {data.participants.map((participant) => (
              <option key={participant.id} value={participant.id}>
                {participant.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {overview.length === 0 ? (
        <Card>
          <p className="text-sm text-pine-300">Ingen øl er smakt ennå. Vurderingene dukker opp her når smakingen er i gang.</p>
        </Card>
      ) : (
        overview.map((entry) => (
          <BeerSection
            key={entry.beer.id}
            entry={entry}
            isCurrent={data.session.status === 'tasting' && data.session.current_beer_id === entry.beer.id}
            total={data.participants.length}
            editing={editing}
            onEdit={edit}
            actions={actions}
          />
        ))
      )}
    </div>
  )
}

interface BeerSectionProps {
  entry: BeerOverview
  isCurrent: boolean
  /** All guests, for the «4 av 7» count even when filtered to one guest. */
  total: number
  editing: string | null
  onEdit: (key: string | null) => void
  actions: AdminActions
}

const BeerSection = ({ entry, isCurrent, total, editing, onEdit, actions }: BeerSectionProps) => {
  const { beer, average, ratedCount, rows } = entry
  const titleId = `overview-beer-${beer.id}`

  return (
    <Card aria-labelledby={titleId} className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Eyebrow>
            Øl {beer.position}
            {isCurrent ? ' · smakes nå' : beer.revealed ? ' · avslørt' : ''}
          </Eyebrow>
          <h2 id={titleId} className="mt-1 truncate text-lg font-semibold">
            {beer.name}
          </h2>
          {beer.brewery && <p className="truncate text-sm text-pine-300">{beer.brewery}</p>}
        </div>
        <div className="shrink-0 text-right">
          <p className="font-display text-2xl leading-none text-gold-300">
            <span className="sr-only">Snitt </span>
            {average === null ? '–' : formatScore(average)}
          </p>
          <p className="mt-1 text-xs text-pine-300">
            {ratedCount} av {total} har ratet
          </p>
        </div>
      </div>

      <ul className="mt-4 flex flex-col divide-y divide-white/6">
        {rows.map((row) => {
          const key = `${row.participant.id}:${beer.id}`
          return (
            <li key={key} className="py-3 first:pt-0 last:pb-0">
              {editing === key ? (
                <RatingEditor
                  participant={row.participant}
                  beerId={beer.id}
                  existing={row.rating}
                  actions={actions}
                  onDone={() => onEdit(null)}
                />
              ) : (
                <RatingRow row={row} onEdit={() => onEdit(key)} />
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

const RatingRow = ({ row, onEdit }: { row: OverviewRow; onEdit: () => void }) => {
  const { participant, rating } = row
  const tags = rating ? ratingTags(rating) : []

  return (
    <div className="flex items-start gap-3">
      <Avatar participant={participant} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-medium">{participant.name}</p>
          {rating ? (
            <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-gold-300">
              <Die value={rating.score} tone="gold" className="size-5" />
              <span className="sr-only">Terningkast </span>
              {rating.score}
            </span>
          ) : (
            <span className="shrink-0 text-sm text-pine-300/70">Ikke ratet</span>
          )}
        </div>
        {rating?.comment && <p className="mt-1 text-sm break-words text-snow/85 italic">«{rating.comment}»</p>}
        {tags.length > 0 && (
          <ul aria-label={`Stikkord fra ${participant.name}`} className="mt-1.5 flex flex-wrap gap-1">
            {tags.map((tag) => (
              <li key={tag} className="rounded-full border border-white/10 bg-pine-900/60 px-2 py-0.5 text-xs text-snow/90">
                {tagLabel(tag)}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button variant="secondary" size="sm" className="shrink-0" onClick={onEdit} aria-label={`${rating ? 'Endre' : 'Legg til'} vurdering for ${participant.name}`}>
        {rating ? 'Endre' : 'Legg til'}
      </Button>
    </div>
  )
}

interface RatingEditorProps {
  participant: Participant
  beerId: string
  existing: Rating | null
  actions: AdminActions
  onDone: () => void
}

/** Inline form for the host to set a guest's score, description and tags. */
const RatingEditor = ({ participant, beerId, existing, actions, onDone }: RatingEditorProps) => {
  const [score, setScore] = useState<number | null>(existing?.score ?? null)
  const [comment, setComment] = useState(existing?.comment ?? '')
  const [tags, setTags] = useState<string[]>(() => [...(existing ? ratingTags(existing) : [])])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const commentId = useId()
  const { setRating, deleteRating } = actions
  const pending = setRating.isPending || deleteRating.isPending

  const save = () => {
    if (score === null) return
    setRating.mutate(
      { participantId: participant.id, beerId, score, comment: comment.trim(), tags },
      { onSuccess: onDone },
    )
  }

  return (
    <form
      aria-label={`Endre vurdering for ${participant.name}`}
      onSubmit={(event) => {
        event.preventDefault()
        save()
      }}
      className="flex animate-rise flex-col gap-4 rounded-xl bg-pine-950/40 p-3"
    >
      <div className="flex items-center gap-2">
        <Avatar participant={participant} size="sm" />
        <p className="font-medium">{participant.name}</p>
      </div>

      <DiceRating value={score} onChange={setScore} disabled={pending} label="Terningkast" />

      <div className="flex flex-col gap-2">
        <label htmlFor={commentId} className="text-sm font-medium text-pine-300">
          Beskrivelse
        </label>
        <textarea
          id={commentId}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={COMMENT_MAX}
          rows={3}
          disabled={pending}
          className="resize-none rounded-xl border border-white/10 bg-pine-950/60 px-4 py-3 text-snow placeholder:text-pine-300/50 focus:border-gold-500 focus:outline-none"
        />
      </div>

      <TagPicker value={tags} onChange={setTags} disabled={pending} variant="collapsed" />

      <ErrorText error={setRating.error ?? deleteRating.error} />

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={score === null || pending}>
          {setRating.isPending ? 'Lagrer …' : 'Lagre'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={onDone}
        >
          Avbryt
        </Button>
        {existing && (
          <Button variant="danger" size="sm" className="ml-auto" disabled={pending} onClick={() => setConfirmDelete(true)}>
            Slett
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Slette vurderingen?"
        description={`Terningkastet, beskrivelsen og stikkordene til ${participant.name} for denne ølen fjernes.`}
        confirmLabel="Slett vurderingen"
        confirmVariant="danger"
        onConfirm={() => deleteRating.mutate({ participantId: participant.id, beerId }, { onSuccess: onDone })}
      />
    </form>
  )
}
