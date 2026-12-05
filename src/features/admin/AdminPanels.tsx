import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import type { AdminActions } from '../../api/mutations'
import type { TastingData } from '../../api/queries'
import { Avatar } from '../../components/Avatar'
import { BeerHero } from '../../components/BeerHero'
import { Button } from '../../components/Button'
import { Card, Eyebrow } from '../../components/Card'
import { BellIcon } from '../../components/BellIcon'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ErrorText } from '../../components/Layout'
import { LandedScore, RollingDie } from '../../components/RollingDie'
import { computeAwards } from '../../lib/awards'
import { summarizeBeerGuesses } from '../../lib/guesses'
import { computeProgress, needsReminder } from '../../lib/nudges'
import type { RouletteState } from '../roulette/RouletteOverlay'
import { cn } from '../../lib/cn'
import { joinNames } from '../../lib/format'

interface PanelProps {
  data: TastingData
  actions: AdminActions
}

/** Public link without the admin key, so it's safe to show and share. */
const guestUrl = () => `${window.location.origin}${window.location.pathname}`

// ------------------------------------------------------------------ lobby

export const AdminLobby = ({ data, actions, onOpenBeers }: PanelProps & { onOpenBeers: () => void }) => (
  <>
    <ShareCard />
    <BeersSummary data={data} onOpenBeers={onOpenBeers} />
    <ParticipantsCard data={data} actions={actions} />
    <Card className="sticky bottom-3 z-10 bg-pine-800/95">
      <ErrorText error={actions.start.error} />
      <Button size="lg" fullWidth disabled={data.beers.length === 0 || actions.start.isPending} onClick={() => actions.start.mutate()}>
        {data.beers.length === 0 ? 'Legg inn øl for å starte' : 'Start smakingen'}
      </Button>
    </Card>
  </>
)

/** The beer list lives on its own tab; the lobby only shows where things stand. */
const BeersSummary = ({ data, onOpenBeers }: { data: TastingData; onOpenBeers: () => void }) => (
  <Card className="flex items-center gap-4">
    <div className="min-w-0 flex-1">
      <h2 className="text-base font-semibold">Kveldens øl</h2>
      <p className="mt-0.5 text-sm text-pine-300">
        {data.beers.length === 0 ? 'Ingen øl lagt inn ennå' : `${data.beers.length} øl`}
        {data.session.blind ? ' · blindsmaking' : ' · åpen smaking'}
        {data.session.blind && data.decoys.length > 0 ? ` · ${data.decoys.length} lure øl` : ''}
      </p>
    </div>
    <Button variant={data.beers.length === 0 ? 'primary' : 'secondary'} size="sm" onClick={onOpenBeers}>
      {data.beers.length === 0 ? 'Legg inn øl' : 'Endre'}
    </Button>
  </Card>
)

const ShareCard = () => {
  const [copied, setCopied] = useState(false)
  const url = guestUrl()

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Card className="flex flex-col items-center gap-4 text-center" aria-labelledby="share-title">
      <div>
        <Eyebrow>Inviter gjestene</Eyebrow>
        <h2 id="share-title" className="mt-1 text-base font-semibold">
          Skann for å bli med
        </h2>
      </div>
      <div className="rounded-xl bg-snow p-4">
        <QRCodeSVG value={url} size={200} bgColor="#fdf6e3" fgColor="#0d1f17" title={`QR-kode til ${url}`} />
      </div>
      <p className="break-all text-sm text-pine-300">{url}</p>
      <Button variant="secondary" size="sm" onClick={() => void copy()}>
        {copied ? 'Kopiert ✓' : 'Kopier lenke'}
      </Button>
    </Card>
  )
}

export const BlindToggle = ({ blind, actions }: { blind: boolean; actions: AdminActions }) => (
  <Card className="flex items-center justify-between gap-4">
    <div>
      <h2 id="blind-label" className="font-semibold">
        Blindsmaking
      </h2>
      <p id="blind-description" className="text-sm text-pine-300">
        Gjestene ser «Øl #3» og kan gjette hvilken øl det er til du avslører navnet.
      </p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={blind}
      aria-labelledby="blind-label"
      aria-describedby="blind-description"
      disabled={actions.setBlind.isPending}
      onClick={() => actions.setBlind.mutate(!blind)}
      className={cn(
        'relative h-8 w-14 shrink-0 rounded-full transition',
        blind ? 'bg-gold-500' : 'bg-white/15',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-1 left-1 size-6 rounded-full bg-snow shadow transition-transform',
          blind && 'translate-x-6',
        )}
      />
    </button>
  </Card>
)

const ParticipantsCard = ({ data, actions }: PanelProps) => (
  <Card aria-labelledby="participants-title">
    <h2 id="participants-title" className="text-base font-semibold">
      Deltakere <span className="text-pine-300">({data.participants.length})</span>
    </h2>
    {data.participants.length === 0 ? (
      <p className="mt-2 text-sm text-pine-300">Ingen har blitt med ennå.</p>
    ) : (
      <ul className="mt-3 flex flex-wrap gap-2">
        {data.participants.map((participant) => (
          <li key={participant.id} className="flex items-center gap-2 rounded-full bg-white/8 py-1 pr-1 pl-1 text-sm">
            <Avatar participant={participant} size="sm" />
            {participant.name}
            <button
              type="button"
              aria-label={`Fjern ${participant.name}`}
              className="grid size-6 place-items-center rounded-full text-pine-300 hover:bg-berry-500/20 hover:text-berry-400"
              onClick={() => {
                if (window.confirm(`Fjerne ${participant.name}? Terningkastene deres slettes.`)) {
                  actions.removeParticipant.mutate(participant.id)
                }
              }}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    )}
  </Card>
)

// ------------------------------------------------------------------ tasting

type TastingStep = 'reveal' | 'next'

export const AdminTasting = ({
  data,
  actions,
  adminParticipantId,
}: PanelProps & {
  /** The admin's own guest profile when they taste along; left out of «Gjett ølen». */
  adminParticipantId: string | null
}) => {
  // Step waiting for confirmation because not everyone has rated yet.
  const [unconfirmed, setUnconfirmed] = useState<TastingStep | null>(null)
  const beer = data.beers.find((candidate) => candidate.id === data.session.current_beer_id)
  if (!beer) return <Card>Fant ikke nåværende øl.</Card>

  const beerRatings = data.ratings.filter((rating) => rating.beer_id === beer.id)
  const ratedIds = new Set(beerRatings.map((rating) => rating.participant_id))
  const isLast = beer.position >= data.beers.length
  const isFirst = beer.position <= 1
  const everyoneRated = data.participants.length > 0 && ratedIds.size >= data.participants.length
  const average = beerRatings.length
    ? beerRatings.reduce((sum, rating) => sum + rating.score, 0) / beerRatings.length
    : null
  const guessSummary = summarizeBeerGuesses(
    beer.id,
    data.guesses.filter((guess) => guess.participant_id !== adminParticipantId),
  )
  const guesserCount = data.participants.filter((participant) => participant.id !== adminParticipantId).length
  const missing = data.participants.filter((participant) => !ratedIds.has(participant.id))
  const progress = computeProgress(data.participants, data.ratings, beer.id)
  const toRemind = progress.filter(needsReminder)
  const pending = actions.stepBeer.isPending || actions.revealBeer.isPending

  const run = (step: TastingStep) => (step === 'reveal' ? actions.revealBeer.mutate() : actions.stepBeer.mutate(1))
  /** Asks first when someone still hasn't rated this beer. */
  const guarded = (step: TastingStep) => (missing.length > 0 ? setUnconfirmed(step) : run(step))
  const nextLabel = isLast ? 'Til kåringene' : 'Neste øl'
  const error = actions.stepBeer.error ?? actions.revealBeer.error ?? actions.openRoulette.error
  const canRoulette = data.participants.length >= 2

  return (
    <>
      <Card className="pt-6">
        {/* The admin always sees the real name. */}
        <BeerHero beer={beer} total={data.beers.length} hidden={false} />
        <p className="mt-3 text-center text-sm">
          {data.session.blind && !beer.revealed ? (
            <span className="rounded-full bg-berry-500/20 px-3 py-1 text-berry-400">Skjult for gjestene</span>
          ) : (
            beer.revealed && average !== null ? (
              <AdminRevealedAverage key={beer.id} value={average} />
            ) : (
              <span className="rounded-full bg-gold-500/15 px-3 py-1 text-gold-300">Synlig for gjestene</span>
            )
          )}
        </p>
      </Card>

      <Card aria-labelledby="rated-title">
        <div className="flex items-baseline justify-between">
          <h2 id="rated-title" className="text-base font-semibold">
            Hvem har ratet?
          </h2>
          <p className={cn('font-display text-2xl font-semibold', everyoneRated ? 'text-gold-400' : 'text-pine-300')}>
            {ratedIds.size}/{data.participants.length}
          </p>
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {progress.map(({ participant, rated, noted }) => (
            <li
              key={participant.id}
              className={cn(
                'flex items-center gap-2 rounded-xl px-3 py-2 text-sm',
                rated ? 'bg-pine-700 text-snow' : 'bg-white/3 text-pine-300',
              )}
            >
              <Avatar participant={participant} size="sm" className={rated ? undefined : 'opacity-50 grayscale'} />
              <span className="min-w-0 flex-1 truncate">{participant.name}</span>
              <StatusIcon kind="dice" done={rated} />
              <StatusIcon kind="note" done={noted} />
              <span className="sr-only">
                {rated ? 'har ratet' : 'mangler terningkast'}, {noted ? 'har beskrivelse' : 'mangler beskrivelse'}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex items-center gap-3 text-xs text-pine-300" aria-hidden="true">
          <span className="flex items-center gap-1"><StatusIcon kind="dice" done /> terningkast</span>
          <span className="flex items-center gap-1"><StatusIcon kind="note" done /> beskrivelse/stikkord</span>
        </p>
        {toRemind.length > 0 && (
          <div className="mt-3">
            <Button
              variant="secondary"
              fullWidth
              disabled={actions.nudge.isPending}
              onClick={() => actions.nudge.mutate(toRemind.map((entry) => entry.participant.id))}
            >
              <BellIcon className="size-4" /> Send påminnelse til {toRemind.length}
            </Button>
            <p className="mt-1.5 min-h-4 text-center text-xs text-gold-300" role="status">
              {actions.nudge.isSuccess && !actions.nudge.isPending && 'Påminnelse sendt'}
            </p>
            <ErrorText error={actions.nudge.error} />
          </div>
        )}
        {data.session.blind && (
          <p className="mt-3 text-sm text-pine-300">
            Gjett ølen: {guessSummary.total} av {guesserCount} har gjettet
            {beer.revealed && guessSummary.total > 0 && (
              <span className="text-gold-300"> · {guessSummary.correct} riktig</span>
            )}
          </p>
        )}
      </Card>

      <Card className="sticky bottom-3 z-10 flex flex-col gap-2 bg-pine-800/95">
        <ErrorText error={error} />
        {!beer.revealed && (
          <Button variant={everyoneRated ? 'primary' : 'secondary'} size="lg" fullWidth disabled={pending} onClick={() => guarded('reveal')}>
            {data.session.blind ? 'Avslør øl og snitt' : 'Vis snitt'}
          </Button>
        )}
        <Button
          variant="secondary"
          fullWidth
          disabled={!canRoulette || actions.openRoulette.isPending}
          onClick={() => actions.openRoulette.mutate(true)}
        >
          <ShotIcon className="size-5 text-gold-400" /> Shot-rulett
        </Button>
        {!canRoulette && (
          <p className="-mt-1 text-center text-xs text-pine-300">Ruletten trenger minst to deltakere.</p>
        )}
        <div className="flex gap-2">
          <Button variant="secondary" size="lg" aria-label="Forrige øl" disabled={isFirst || pending} onClick={() => actions.stepBeer.mutate(-1)}>
            ←
          </Button>
          <Button
            size="lg"
            fullWidth
            variant={beer.revealed || !data.session.blind ? 'primary' : 'secondary'}
            disabled={pending}
            onClick={() => guarded('next')}
          >
            {isLast ? 'Til kåringene' : 'Neste øl →'}
          </Button>
        </div>
      </Card>
      <ConfirmDialog
        open={unconfirmed !== null && missing.length > 0}
        onOpenChange={(open) => !open && setUnconfirmed(null)}
        title={`${missing.length} har ikke ratet ennå`}
        description={`${joinNames(missing.map((participant) => participant.name))} har ikke gitt terningkast på ${beer.name}.`}
        confirmLabel={unconfirmed === 'reveal' ? 'Avslør likevel' : `${nextLabel} likevel`}
        onConfirm={() => unconfirmed && run(unconfirmed)}
      >
        <ul className="mt-4 flex flex-wrap gap-2" aria-hidden="true">
          {missing.map((participant) => (
            <li key={participant.id} className="flex items-center gap-2 rounded-full bg-pine-950/50 py-1 pr-3 pl-1 text-sm">
              <Avatar participant={participant} size="sm" />
              {participant.name}
            </li>
          ))}
        </ul>
        <Button
          variant="ghost"
          fullWidth
          className="mt-4 text-gold-300"
          disabled={actions.nudge.isPending}
          onClick={() => {
            actions.nudge.mutate(missing.map((participant) => participant.id))
            setUnconfirmed(null)
          }}
        >
          <BellIcon className="size-4" /> Send påminnelse og vent
        </Button>
      </ConfirmDialog>
    </>
  )
}

// ------------------------------------------------------------------ results

export const AdminResults = ({ data, actions }: PanelProps) => {
  const total = computeAwards(data.beers, data.participants, data.ratings, data.guesses).length
  const revealed = Math.min(data.session.awards_revealed, total)

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold">Styr prisutdelingen</h2>
        <p className="font-display text-2xl font-semibold text-gold-400">
          {revealed}/{total}
        </p>
      </div>
      <ErrorText error={actions.setAwardsRevealed.error} />
      <Button size="lg" fullWidth disabled={revealed >= total || actions.setAwardsRevealed.isPending} onClick={() => actions.setAwardsRevealed.mutate(revealed + 1)}>
        {revealed >= total ? 'Alle kåringer er avslørt' : 'Avslør neste kåring'}
      </Button>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" size="sm" disabled={revealed === 0} onClick={() => actions.setAwardsRevealed.mutate(revealed - 1)}>
          Angre én
        </Button>
        <Button variant="secondary" size="sm" disabled={revealed >= total} onClick={() => actions.setAwardsRevealed.mutate(total)}>
          Vis alle
        </Button>
      </div>
    </Card>
  )
}

interface RouletteControlsProps {
  state: RouletteState
  actions: AdminActions
}

/** The admin's buttons under the roulette wheel. */
export const RouletteControls = ({ state, actions }: RouletteControlsProps) => (
  <>
    <ErrorText error={actions.spinRoulette.error ?? actions.openRoulette.error} />
    <Button size="lg" fullWidth disabled={state.spinning || actions.spinRoulette.isPending} onClick={() => actions.spinRoulette.mutate()}>
      {state.spinning ? 'Spinner …' : state.hasSpin ? 'Spinn igjen' : 'Spinn hjulet'}
    </Button>
    <Button variant="secondary" fullWidth disabled={actions.openRoulette.isPending} onClick={() => actions.openRoulette.mutate(false)}>
      Lukk ruletten
    </Button>
  </>
)

const ShotIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M5 3h14l-2 17a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z" />
    <path d="M6.2 10h11.6" />
  </svg>
)

// ------------------------------------------------------------------ always

type ResetKind = 'ratings' | 'everything'

const RESET_COPY: Record<ResetKind, { title: string; confirmLabel: string; keeps: string }> = {
  ratings: {
    title: 'Start på nytt for alle?',
    confirmLabel: 'Ja, start på nytt',
    keeps: 'Deltakere, selfies, øl og lure øl beholdes.',
  },
  everything: {
    title: 'Slette alt og alle?',
    confirmLabel: 'Ja, slett alt',
    keeps: 'Bare ølene og de lure ølene beholdes. Gjestene må bli med på nytt.',
  },
}

/** Rarely used actions: skip to awards, start over, log out. Destructive steps ask first. */
export const DangerZone = ({ data, actions, onLogout }: PanelProps & { onLogout: () => void }) => {
  const [pendingReset, setPendingReset] = useState<ResetKind | null>(null)
  const copy = pendingReset ? RESET_COPY[pendingReset] : null
  const deleted = [
    'alle terningkast',
    'beskrivelser',
    'stikkord',
    ...(data.guesses.length > 0 ? ['gjetninger'] : []),
    ...(pendingReset === 'everything' ? ['alle deltakere'] : []),
  ]

  return (
    <details className="rounded-xl border border-berry-500/20 bg-pine-950/40 p-5">
      <summary className="cursor-pointer font-semibold text-berry-400">Flere valg og nullstilling</summary>
      <div className="mt-4 flex flex-col gap-2">
        <ErrorText error={actions.reset.error ?? actions.showResults.error} />
        {data.session.status === 'tasting' && (
          <Button variant="secondary" fullWidth onClick={() => actions.showResults.mutate()}>
            Hopp rett til kåringene
          </Button>
        )}
        <Button variant="danger" fullWidth disabled={actions.reset.isPending} onClick={() => setPendingReset('ratings')}>
          Start på nytt for alle
        </Button>
        <p className="mb-2 text-xs text-pine-300">
          Sletter alle ratinger og sender alle tilbake til startskjermen. Deltakere og øl beholdes.
        </p>
        <Button variant="danger" fullWidth disabled={actions.reset.isPending} onClick={() => setPendingReset('everything')}>
          Nullstill alt (behold øl)
        </Button>
        <p className="text-xs text-pine-300">Fint etter en testrunde før gjestene kommer.</p>
        <Button variant="secondary" fullWidth className="mt-2" onClick={onLogout}>
          Logg ut som admin
        </Button>
      </div>
      <ConfirmDialog
        open={copy !== null}
        onOpenChange={(open) => !open && setPendingReset(null)}
        title={copy?.title ?? ''}
        description={`Alle mobiler går tilbake til startskjermen. ${copy?.keeps ?? ''}`}
        confirmLabel={copy?.confirmLabel ?? ''}
        confirmVariant="danger"
        cancelLabel="Avbryt"
        onConfirm={() => pendingReset && actions.reset.mutate(pendingReset === 'everything')}
      >
        <p className="mt-4 text-sm text-snow">
          Dette slettes: {joinNames(deleted)}. <span className="text-berry-400">Det kan ikke angres.</span>
        </p>
      </ConfirmDialog>
    </details>
  )
}

/** Small done/missing marker for a guest's dice score or note. */
const StatusIcon = ({ kind, done }: { kind: 'dice' | 'note'; done: boolean }) => (
  <svg
    viewBox="0 0 16 16"
    aria-hidden="true"
    className={cn('size-4 shrink-0 fill-none', done ? 'stroke-gold-400' : 'stroke-pine-300/40')}
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {kind === 'dice' ? (
      <>
        <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" />
        <circle cx="6" cy="6" r="0.6" className={done ? 'fill-gold-400' : 'fill-pine-300/40'} />
        <circle cx="10" cy="10" r="0.6" className={done ? 'fill-gold-400' : 'fill-pine-300/40'} />
      </>
    ) : (
      <>
        <path d="M3 3.5h10M3 7h10M3 10.5h6" />
      </>
    )}
  </svg>
)

/** The «Avslørt» pill: a small die rolls in and lands on the average, same as on the guests' phones. */
const AdminRevealedAverage = ({ value }: { value: number }) => {
  const [landed, setLanded] = useState(false)
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-gold-500/15 py-1 pr-3 pl-1.5 text-gold-300">
      <RollingDie value={value} delayMs={200} tone="gold" className="size-6" onLand={() => setLanded(true)} />
      <span>
        Avslørt · snitt <LandedScore value={value} landed={landed} />
      </span>
    </span>
  )
}
