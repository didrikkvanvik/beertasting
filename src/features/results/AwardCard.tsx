import { Avatar } from '../../components/Avatar'
import { Card } from '../../components/Card'
import type { Award } from '../../lib/awards'
import { cn } from '../../lib/cn'
import { formatScore, joinNames } from '../../lib/format'
import type { BeerSpread } from '../../lib/stats'
import { useCountUp } from '../../lib/useCountUp'

interface AwardCardProps {
  award: Award
  /** The most recently revealed award: animates in and counts up. */
  isNew: boolean
  /** Beers ranked by average, used for the podium on the winner card. */
  ranking: BeerSpread[]
}

/** One award. The evening's winner gets a hero card with a podium. */
export const AwardCard = ({ award, isNew, ranking }: AwardCardProps) => {
  if (award.id === 'best-beer') return <WinnerCard award={award} isNew={isNew} ranking={ranking} />
  return award.people ? <PersonAward award={award} isNew={isNew} /> : <BeerAward award={award} isNew={isNew} />
}

interface ScoreProps {
  value: number
  isNew: boolean
  /** 0 shows a whole number (counts), otherwise one decimal. */
  decimals?: number
  className?: string
}

const Score = ({ value, isNew, decimals = 1, className }: ScoreProps) => {
  const shown = useCountUp(value, isNew)
  return (
    <span className={cn('font-display font-semibold tracking-tight text-gold-400 tabular-nums', className)}>
      {decimals === 0 ? Math.round(shown) : formatScore(shown)}
    </span>
  )
}

const Eyebrow = ({ children }: { children: string }) => (
  <h2 className="text-[11px] font-medium tracking-[0.14em] text-gold-400 uppercase">{children}</h2>
)

const BeerAward = ({ award, isNew }: { award: Award; isNew: boolean }) => {
  const brewery = award.beers?.map((beer) => beer.brewery).filter(Boolean).join(', ')
  const names = award.beers?.map((beer) => beer.name) ?? award.winners

  return (
    <Card className={cn('flex items-stretch overflow-hidden p-0', isNew && 'animate-reveal border-white/12')}>
      <div className="flex w-26 shrink-0 flex-col items-center justify-center gap-0.5 border-r border-white/6 bg-pine-900/50 py-5">
        <Score value={award.score} isNew={isNew} className="text-4xl" />
        <span className="text-[11px] tracking-wider text-pine-300 uppercase">{award.scoreLabel}</span>
      </div>
      <div className="min-w-0 flex-1 px-5 py-5">
        <Eyebrow>{award.title}</Eyebrow>
        <p className="mt-1.5 font-display text-2xl leading-tight font-semibold tracking-tight text-balance">{joinNames(names)}</p>
        <p className="mt-1 text-sm text-pine-300">{brewery || award.description}</p>
      </div>
    </Card>
  )
}

const PersonAward = ({ award, isNew }: { award: Award; isNew: boolean }) => (
  <Card className={cn('flex items-center gap-5 px-5 py-5', isNew && 'animate-reveal border-white/12')}>
    <div className="flex shrink-0 -space-x-4">
      {award.people?.map((person) => (
        <Avatar key={person.id} participant={person} size="xl" className="ring-4 ring-pine-800" />
      ))}
    </div>
    <div className="min-w-0 flex-1">
      <Eyebrow>{award.title}</Eyebrow>
      <p className="mt-1 font-display text-3xl leading-tight font-semibold tracking-tight text-balance">{joinNames(award.winners)}</p>
      <p className="mt-1 flex items-baseline gap-1.5 text-sm text-pine-300">
        <Score value={award.score} isNew={isNew} decimals={award.scoreDecimals} className="text-xl" />
        {award.id === 'average-rater' ? award.detail : award.scoreLabel}
      </p>
    </div>
  </Card>
)

const PODIUM_ORDER = [1, 0, 2] as const
const PODIUM_HEIGHT = ['h-24', 'h-16', 'h-11'] as const

const WinnerCard = ({ award, isNew, ranking }: AwardCardProps) => {
  const winner = award.beers?.[0]
  const podium = ranking.slice(0, 3)

  return (
    <Card className={cn('overflow-hidden border-gold-500/40 px-5 pt-7 pb-0 text-center', isNew && 'animate-reveal')}>
      <Eyebrow>{award.title}</Eyebrow>
      <p className="mt-2 font-display text-4xl leading-[1.05] font-semibold tracking-tight text-balance">
        {joinNames(award.beers?.map((beer) => beer.name) ?? award.winners)}
      </p>
      {winner?.brewery && <p className="mt-1 text-sm text-pine-300">{winner.brewery}</p>}
      <p className="mt-4 flex items-baseline justify-center gap-2">
        <Score value={award.score} isNew={isNew} className="text-7xl leading-none" />
        <span className="text-sm text-pine-300">snitt</span>
      </p>

      {podium.length >= 2 && (
        <ol className="mt-8 grid grid-cols-3 items-end gap-2" aria-label="Topp 3">
          {PODIUM_ORDER.filter((rank) => podium[rank]).map((rank) => {
            const stat = podium[rank] as BeerSpread
            return (
              <li key={stat.beer.id} className={cn('flex flex-col items-center', isNew && 'animate-rise')} style={{ animationDelay: `${300 + (2 - rank) * 150}ms` }}>
                <span className="line-clamp-2 px-1 text-xs leading-tight font-medium text-snow">{stat.beer.name}</span>
                <span className="mt-1 mb-2 text-sm text-gold-400 tabular-nums">{formatScore(stat.average ?? 0)}</span>
                <span
                  className={cn(
                    'flex w-full items-start justify-center rounded-t-lg pt-2 font-display text-xl font-semibold',
                    PODIUM_HEIGHT[rank],
                    rank === 0 ? 'bg-gold-400 text-pine-950' : 'bg-pine-700 text-snow',
                  )}
                >
                  <span className="sr-only">Plass </span>
                  {rank + 1}
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
