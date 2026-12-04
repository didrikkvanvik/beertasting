import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { TastingData } from '../../api/queries'
import { Avatar } from '../../components/Avatar'
import { Button } from '../../components/Button'
import { cn } from '../../lib/cn'
import { currentSpin, previousSpin, SPIN_MS, spinEnd, wheelGuests } from '../../lib/roulette'
import type { Participant, RouletteSpin } from '../../lib/types'

/** What the admin's buttons need to know about the wheel right now. */
export interface RouletteState {
  hasSpin: boolean
  spinning: boolean
}

interface RouletteOverlayProps {
  data: TastingData
  /** The guest looking at this phone; they get the "Ta en shot!" screen if it lands on them. */
  meId?: string | null
  /** Admin buttons under the wheel. Guests get a waiting line instead. */
  controls?: (state: RouletteState) => ReactNode
}

/**
 * Full-screen shot roulette, shown on every phone while the admin has it open.
 * The winner is picked in the database; each phone replays the same spin from its
 * start time, so all wheels stop on the same face together.
 */
export const RouletteOverlay = ({ data, meId, controls }: RouletteOverlayProps) => {
  const openedAt = data.session.roulette_opened_at
  if (data.session.status !== 'tasting' || !openedAt) return null

  const spin = currentSpin(data.spins, openedAt)
  const previous = spin ? previousSpin(data.spins, spin, openedAt) : null
  const resting = previous ? (spinEnd(previous, wheelGuests(data.participants, previous)) ?? 0) : 0

  return (
    <RouletteDialog>
      {spin ? (
        <SpinStage key={spin.id} spin={spin} participants={data.participants} from={resting} meId={meId} controls={controls} />
      ) : (
        <Stage
          title="Hvem tar shotten?"
          subtitle={controls ? 'Trykk spinn når alle ser på skjermen.' : 'Verten spinner straks …'}
          wheel={<Wheel guests={data.participants} rotation={0} />}
          footer={controls?.({ hasSpin: false, spinning: false })}
        />
      )}
    </RouletteDialog>
  )
}

/** Stops the page behind a full-screen overlay from scrolling while it is open. */
const useLockBodyScroll = () => {
  useEffect(() => {
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])
}

/**
 * Fills exactly the visible screen (dvh, so the mobile address bar is accounted for) and never scrolls:
 * the wheel shrinks to fit instead.
 */
const RouletteDialog = ({ children }: { children: ReactNode }) => {
  useLockBodyScroll()
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="roulette-title"
      className="fixed inset-0 z-40 flex h-dvh touch-none flex-col items-center justify-center overflow-hidden overscroll-none bg-pine-950/95 px-5 py-6 backdrop-blur-sm animate-rise"
    >
      {children}
    </div>
  )
}

interface StageProps {
  title: string
  subtitle: string
  wheel: ReactNode
  footer?: ReactNode
}

const Stage = ({ title, subtitle, wheel, footer }: StageProps) => (
  <div className="flex w-full max-w-sm flex-col items-center text-center">
    <p className="text-xs font-medium tracking-[0.12em] text-gold-400 uppercase">Shot-rulett</p>
    <h2 id="roulette-title" className="mt-2 line-clamp-2 font-display text-4xl leading-tight font-semibold tracking-tight text-balance" aria-live="polite">
      {title}
    </h2>
    <p className="mt-1 min-h-5 text-sm text-pine-300">{subtitle}</p>
    {/* Room left for the wheel once the text and buttons above and below have theirs. */}
    <div className={cn('mt-5', footer ? '[--wheel-reserve:24rem]' : '[--wheel-reserve:15rem]')}>{wheel}</div>
    {footer && <div className="mt-6 flex w-full flex-col gap-2">{footer}</div>}
  </div>
)

interface SpinStageProps {
  spin: RouletteSpin
  participants: readonly Participant[]
  from: number
  meId?: string | null
  controls?: (state: RouletteState) => ReactNode
}

/** One spin, from the start of the animation to the result. Keyed by spin, so a re-spin starts fresh. */
const SpinStage = ({ spin, participants, from, meId, controls }: SpinStageProps) => {
  // How far into the spin we are when this phone first sees it (late phones catch up mid-spin).
  const [elapsed] = useState(() => Math.min(SPIN_MS, Math.max(0, Date.now() - Date.parse(spin.spun_at))))
  const [landed, setLanded] = useState(elapsed >= SPIN_MS)
  const [dismissed, setDismissed] = useState(false)

  const guests = wheelGuests(participants, spin)
  const winner = guests.find((guest) => guest.id === spin.winner_id)
  const end = spinEnd(spin, guests, from)
  const isMe = Boolean(meId) && spin.winner_id === meId

  if (!winner || end === null) {
    return <Stage title="Prøv igjen" subtitle="Den heldige har forlatt festen." wheel={null} footer={controls?.({ hasSpin: true, spinning: false })} />
  }

  return (
    <>
      <Stage
        title={landed ? (isMe ? 'Det ble deg!' : `${winner.name}!`) : 'Hvem tar shotten?'}
        subtitle={landed ? (isMe ? 'Skål!' : `${winner.name} tar en shot`) : 'Hjulet spinner …'}
        wheel={
          <Wheel
            guests={guests}
            rotation={end}
            spin={{ from, delayMs: -elapsed, onEnd: () => setLanded(true) }}
            winnerId={landed ? winner.id : undefined}
          />
        }
        footer={controls?.({ hasSpin: true, spinning: !landed })}
      />
      {landed && isMe && !dismissed && <ShotScreen winner={winner} onDone={() => setDismissed(true)} />}
    </>
  )
}

interface WheelProps {
  guests: readonly Participant[]
  /** Resting rotation, or where the spin ends. */
  rotation: number
  spin?: { from: number; delayMs: number; onEnd: () => void }
  /** Highlighted once the wheel has stopped. */
  winnerId?: string
}

const SLICE_COLORS = ['var(--color-pine-700)', 'var(--color-pine-800)', 'var(--color-pine-600)']

const sliceColor = (index: number, count: number) =>
  // With an odd count the last slice would touch a slice of the same colour.
  SLICE_COLORS[count % 2 === 1 && index === count - 1 ? 2 : index % 2]

/** The wheel itself: one slice per guest, pointer at the top. Decorative; the result is announced as text. */
const Wheel = ({ guests, rotation, spin, winnerId }: WheelProps) => {
  const count = Math.max(guests.length, 1)
  const slice = 360 / count
  const background = `conic-gradient(${guests
    .map((_, index) => `${sliceColor(index, count)} ${index * slice}deg ${(index + 1) * slice}deg`)
    .join(', ')})`
  // As big as the slices allow: photos are the point of the wheel. Sized in cqw (share of the
  // wheel's width), so they shrink with the wheel on short screens instead of overlapping.
  const avatarClass =
    count <= 6 ? 'size-[21cqw] text-[6.3cqw]' : count === 7 ? 'size-[17cqw] text-[5.3cqw]' : count <= 12 ? 'size-[12.5cqw] text-[3.7cqw]' : 'size-[8.5cqw] text-[3.2cqw]'

  const spinStyle = spin
    ? ({ '--spin-from': `${spin.from}deg`, '--spin-to': `${rotation}deg`, animationDelay: `${spin.delayMs}ms` } as CSSProperties)
    : { transform: `rotate(${rotation}deg)` }

  return (
    <div className="@container relative size-[min(88vw,380px,calc(100dvh-var(--wheel-reserve,15rem)))]" aria-hidden="true">
      <div className="absolute -inset-2 rounded-full bg-gold-500/10 blur-xl" />
      <div
        className={cn('relative size-full rounded-full border-4 border-gold-500/70 shadow-2xl', spin && 'animate-roulette')}
        style={{ ...spinStyle, background }}
        onAnimationEnd={spin?.onEnd}
      >
        {guests.map((guest, index) => (
          <span key={guest.id}>
            <span
              className="absolute top-0 left-1/2 h-1/2 w-px origin-bottom bg-gold-400/25"
              style={{ transform: `translateX(-50%) rotate(${index * slice}deg)` }}
            />
            <span
              className="absolute inset-0 flex justify-center pt-[6%]"
              style={{ transform: `rotate(${(index + 0.5) * slice}deg)` }}
            >
              <span
                className={cn(
                  'flex flex-col items-center gap-1 transition duration-500',
                  winnerId && (winnerId === guest.id ? 'scale-110' : 'opacity-35'),
                )}
              >
                <Avatar
                  participant={guest}
                  className={cn(avatarClass, winnerId === guest.id && 'ring-gold-400')}
                />
                {count <= 12 && (
                  <span className="max-w-[17cqw] truncate text-[max(9px,2.9cqw)] leading-none font-medium text-snow">{guest.name}</span>
                )}
              </span>
            </span>
          </span>
        ))}
        <span className="absolute inset-[41%] rounded-full border-2 border-gold-500/60 bg-pine-900 shadow-inner" />
      </div>
      {/* Pointer */}
      <span className="absolute -top-3 left-1/2 size-0 -translate-x-1/2 border-x-[13px] border-t-[22px] border-x-transparent border-t-gold-400 drop-shadow-lg" />
    </div>
  )
}

/** Matches the 1100 ms animation delay on the shot screen. */
const SHOT_DELAY_MS = 1100

const BURST_ANGLES = Array.from({ length: 12 }, (_, index) => index * 30)

/** The big moment on the winner's phone. */
const ShotScreen = ({ winner, onDone }: { winner: Participant; onDone: () => void }) => {
  useLockBodyScroll()
  // The screen fades in a beat after the wheel stops, so the winner sees it land first.
  useEffect(() => {
    const timer = window.setTimeout(() => navigator.vibrate?.([250, 100, 250, 100, 500]), SHOT_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="shot-title"
      className="fixed inset-0 z-50 flex h-dvh animate-rise touch-none flex-col items-center justify-center overflow-hidden overscroll-none bg-pine-950 px-6 text-center [animation-delay:1100ms]"
    >
      <div className="pointer-events-none absolute top-1/2 left-1/2 size-[140vmin] -translate-1/2 rounded-full bg-[radial-gradient(circle,var(--color-gold-500)_0%,transparent_60%)] opacity-25" />
      <div className="relative">
        {BURST_ANGLES.map((angle) => (
          <span
            key={angle}
            className="absolute top-1/2 left-1/2 size-2 animate-burst rounded-full bg-gold-400 [animation-delay:1350ms]"
            style={{ '--angle': `${angle}deg` } as CSSProperties}
          />
        ))}
        <ShotGlass />
      </div>
      <h2 id="shot-title" className="relative mt-8 animate-verdict font-display text-6xl leading-none font-semibold tracking-tight text-gold-400 [animation-delay:1300ms]">
        Ta en shot!
      </h2>
      <div className="relative mt-6 flex animate-verdict flex-col items-center gap-3 [animation-delay:1550ms]">
        <Avatar participant={winner} size="xl" className="ring-4 ring-gold-400" />
        <p className="text-lg text-snow">Hjulet har talt, {winner.name}.</p>
      </div>
      <Button size="lg" className="relative mt-10 w-full max-w-xs animate-verdict [animation-delay:2000ms]" onClick={onDone}>
        Lukk
      </Button>
    </div>
  )
}

const ShotGlass = () => (
  <svg viewBox="0 0 64 64" className="relative size-28 animate-wobble text-gold-400" aria-hidden="true">
    <path d="M8 6h48l-5 48a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
    <path d="M13.2 24h37.6l-3 29.5a2 2 0 0 1-2 1.8H18.2a2 2 0 0 1-2-1.8z" fill="currentColor" className="origin-bottom animate-grow-y [animation-delay:1300ms] [transform-box:fill-box]" />
    <path d="M14 15h36" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
  </svg>
)
