import { createContext, useContext, type PropsWithChildren } from 'react'
import type { TastingData } from '../../api/queries'
import { Avatar } from '../../components/Avatar'
import { Card, Eyebrow } from '../../components/Card'
import { Die } from '../../components/Die'
import { cn } from '../../lib/cn'
import { formatAbv, formatScore } from '../../lib/format'
import { computeGuessFacts } from '../../lib/guesses'
import { topTags } from '../../lib/tags'
import { TopTags } from '../../components/TopTags'
import {
  computeAbvPoints,
  computeBeerSpread,
  computeDistribution,
  computeFunFacts,
  computeJudgeDeltas,
  correlation,
  type AbvPoint,
  type BeerSpread,
  type JudgeDelta,
} from '../../lib/stats'
import type { Beer } from '../../lib/types'
import { useCountUpWhen } from '../../lib/useCountUp'
import { useInView } from '../../lib/useInView'
import { computeShotFacts } from '../../lib/roulette'

/** Position on the 1–6 dice scale as a percentage (1 → 0 %, 6 → 100 %). */
const scalePercent = (score: number): number => ((score - 1) / 5) * 100

/** Signed number with a real minus sign, e.g. "+0,8" / "−0,5". */
const formatSigned = (value: number): string =>
  `${value >= 0 ? '+' : '−'}${formatScore(Math.abs(value))}`

/**
 * Charts and fun facts shown once every award is out. All charts are plain
 * HTML/SVG (no chart library) and every value is also available as text.
 */
export const StatsSection = ({ data }: { data: TastingData }) => {
  const spread = computeBeerSpread(data.beers, data.ratings)
  if (spread.length === 0) return null

  const distribution = computeDistribution(data.ratings)
  const judges = computeJudgeDeltas(data.participants, data.beers, data.ratings)
  const abvPoints = computeAbvPoints(data.beers, data.ratings)
  const facts = [
    ...computeFunFacts(data.participants, data.ratings),
    ...computeGuessFacts(data.beers, data.guesses),
    ...computeShotFacts(data.participants, data.spins),
  ]
  const beersInOrder = [...data.beers].sort((a, b) => a.position - b.position)

  return (
    <section aria-labelledby="stats-title" className="flex flex-col gap-4 animate-rise">
      <div className="mt-4 text-center">
        <Eyebrow>For de nysgjerrige</Eyebrow>
        <h2 id="stats-title" className="mt-2 font-display text-3xl font-semibold">
          Kveldens statistikk
        </h2>
      </div>

      <FunFacts facts={facts} />
      <ChartCard title="Snitt per øl" description="Prikken er snittet, streken viser laveste til høyeste terningkast.">
        <BeerAverageChart stats={spread} />
      </ChartCard>
      <ChartCard title="Terningfordeling" description="Hvor mange ganger hver side av terningen ble kastet.">
        <DistributionChart counts={distribution} />
      </ChartCard>
      <ChartCard title="Hvem ga hva?" description="Alle terningkast, rad for rad.">
        <ScoreHeatmap data={data} beers={beersInOrder} />
      </ChartCard>
      {topTags(data.ratings, 1).length > 0 && (
        <ChartCard title="Smaksprofil" description="De mest brukte stikkordene for hver øl. Tallet er hvor mange som valgte det.">
          <TasteProfile data={data} beers={beersInOrder} />
        </ChartCard>
      )}
      {judges.length > 1 && (
        <ChartCard title="Dommer mot gjengen" description="Hvor mange øyne over eller under snittet hver dommer lå i gjennomsnitt.">
          <JudgeChart judges={judges} />
        </ChartCard>
      )}
      {abvPoints.length >= 3 && (
        <ChartCard title="Gir sterkere øl høyere score?" description="Alkoholprosent mot snittscore. Tallet i prikken er ølnummeret.">
          <AbvScatter points={abvPoints} />
        </ChartCard>
      )}
    </section>
  )
}

/** True once the surrounding chart has scrolled into view. */
const InViewContext = createContext(true)

/** Staggered animation delay; data-driven, so it has to be an inline style. */
const delay = (ms: number) => ({ animationDelay: `${ms}ms` })

/** A number that counts up once its chart is on screen. */
const CountUpScore = ({ value }: { value: number }) => {
  const inView = useContext(InViewContext)
  return <>{formatScore(useCountUpWhen(value, inView))}</>
}

const ChartCard = ({ title, description, children }: PropsWithChildren<{ title: string; description: string }>) => {
  const { ref, inView } = useInView<HTMLDivElement>()
  return (
    <Card>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-pine-300">{description}</p>
      <div ref={ref} className="on-view mt-5" data-inview={inView || undefined}>
        <InViewContext.Provider value={inView}>{children}</InViewContext.Provider>
      </div>
    </Card>
  )
}

// ----------------------------------------------------------------- fun facts

const FunFacts = ({ facts }: { facts: ReturnType<typeof computeFunFacts> }) => {
  const { ref, inView } = useInView<HTMLUListElement>(0.1)
  return (
  <ul ref={ref} className="on-view grid grid-cols-2 gap-3" data-inview={inView || undefined}>
    {facts.map((fact, index) => (
      <li key={fact.id} className="animate-rise rounded-2xl border border-white/6 bg-pine-800 p-4" style={delay(index * 90)}>
        <p className="text-xs font-semibold tracking-wider text-gold-400 uppercase">{fact.label}</p>
        <p className="mt-1 font-display text-xl leading-tight font-semibold break-words">{fact.value}</p>
        <p className="mt-1 text-xs text-pine-300">{fact.detail}</p>
      </li>
    ))}
  </ul>
  )
}

// ------------------------------------------------------- average per beer

const BeerAverageChart = ({ stats }: { stats: BeerSpread[] }) => (
  <div>
    <ol className="flex flex-col gap-4">
      {stats.map((stat, index) => {
        const average = stat.average ?? 0
        const min = stat.min ?? average
        const max = stat.max ?? average
        return (
          <li key={stat.beer.id} title={`${stat.beer.name}: snitt ${formatScore(average)} (${min}–${max})`}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-medium">{stat.beer.name}</span>
              <span className="shrink-0 font-display text-lg font-semibold text-snow tabular-nums">
                <CountUpScore value={average} />
              </span>
            </div>
            <span className="sr-only">{`Snitt ${formatScore(average)}, lavest ${min}, høyest ${max}.`}</span>
            <div aria-hidden="true" className="relative mt-1.5 h-4">
              <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/10" />
              {/* Data-driven positions have to be inline styles. */}
              <div
                className="absolute top-1/2 h-1.5 origin-left -translate-y-1/2 animate-grow-x rounded-full bg-gold-500/35"
                style={{ left: `${scalePercent(min)}%`, width: `${scalePercent(max) - scalePercent(min)}%`, ...delay(index * 150) }}
              />
              <div
                className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 animate-pop-in rounded-full bg-gold-400 ring-2 ring-pine-800"
                style={{ left: `${scalePercent(average)}%`, ...delay(450 + index * 150) }}
              />
            </div>
          </li>
        )
      })}
    </ol>
    <ScaleAxis />
  </div>
)

const ScaleAxis = () => (
  <div aria-hidden="true" className="relative mt-3 h-4 text-xs text-pine-300">
    {[1, 2, 3, 4, 5, 6].map((value) => (
      <span key={value} className="absolute -translate-x-1/2" style={{ left: `${scalePercent(value)}%` }}>
        {value}
      </span>
    ))}
  </div>
)

// ----------------------------------------------------------- distribution

const DistributionChart = ({ counts }: { counts: number[] }) => {
  const max = Math.max(1, ...counts)
  return (
    <ol className="grid grid-cols-6 items-end gap-2">
      {counts.map((count, index) => (
        <li key={index} className="flex flex-col items-center gap-1.5" title={`${index + 1}: ${count} stk`}>
          <span className="sr-only">{`Terning ${index + 1}: ${count} ganger`}</span>
          <span aria-hidden="true" className="animate-rise text-sm font-semibold" style={delay(300 + index * 90)}>
            {count}
          </span>
          <div aria-hidden="true" className="flex h-32 w-full items-end">
            <div
              className={cn('w-full origin-bottom animate-grow-y rounded-t-md bg-gold-500', count === 0 && 'bg-white/10')}
              style={{ height: `${Math.max((count / max) * 100, 2)}%`, ...delay(index * 90) }}
            />
          </div>
          <Die value={index + 1} className="size-8" />
        </li>
      ))}
    </ol>
  )
}

// ---------------------------------------------------------------- heatmap

/** One-hue sequential scale: brighter gold = higher score. */
const CELL_TONE: Record<number, string> = {
  1: 'bg-gold-500/10 text-snow',
  2: 'bg-gold-500/25 text-snow',
  3: 'bg-gold-500/40 text-snow',
  4: 'bg-gold-500/60 text-pine-950',
  5: 'bg-gold-500/80 text-pine-950',
  6: 'bg-gold-400 text-pine-950',
}

const ScoreHeatmap = ({ data, beers }: { data: TastingData; beers: Beer[] }) => {
  const scoreOf = (participantId: string, beerId: string) =>
    data.ratings.find((rating) => rating.participant_id === participantId && rating.beer_id === beerId)?.score

  const raters = data.participants.filter((participant) =>
    data.ratings.some((rating) => rating.participant_id === participant.id),
  )

  return (
    <div>
      <div className="-mx-2 overflow-x-auto px-2">
        <table className="w-full border-separate border-spacing-1 text-center text-sm">
          <caption className="sr-only">Terningkast per deltaker og øl</caption>
          <thead>
            <tr>
              <th scope="col" className="text-left text-xs font-medium text-pine-300">
                <span className="sr-only">Deltaker</span>
              </th>
              {beers.map((beer) => (
                <th key={beer.id} scope="col" className="min-w-8 text-xs font-semibold text-pine-300">
                  <span aria-hidden="true">#{beer.position}</span>
                  <span className="sr-only">{beer.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {raters.map((participant, row) => (
              <tr key={participant.id}>
                <th scope="row" className="pr-1 text-left font-medium">
                  <span className="flex items-center gap-2">
                    <Avatar participant={participant} size="xs" />
                    <span className="max-w-20 truncate">{participant.name}</span>
                  </span>
                </th>
                {beers.map((beer, column) => {
                  const score = scoreOf(participant.id, beer.id)
                  return (
                    <td
                      key={beer.id}
                      className={cn(
                        'h-9 animate-pop-in rounded-lg font-display text-base font-semibold',
                        score ? CELL_TONE[score] : 'text-pine-300/50',
                      )}
                      style={delay(Math.min((row + column) * 70, 1200))}
                    >
                      {score ?? <span aria-label="Ikke ratet">–</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-center gap-1 text-xs text-pine-300" aria-hidden="true">
        <span className="mr-1">Lav</span>
        {[1, 2, 3, 4, 5, 6].map((score) => (
          <span key={score} className={cn('grid size-6 place-items-center rounded-md font-semibold', CELL_TONE[score])}>
            {score}
          </span>
        ))}
        <span className="ml-1">Høy</span>
      </div>
      <BeerKey beers={beers} />
    </div>
  )
}

/** Maps beer numbers used in compact charts to names. */
const BeerKey = ({ beers }: { beers: Beer[] }) => (
  <ol className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-pine-300 sm:grid-cols-2">
    {beers.map((beer) => (
      <li key={beer.id} className="truncate">
        <span className="font-semibold text-snow">#{beer.position}</span> {beer.name}
      </li>
    ))}
  </ol>
)

// ------------------------------------------------------------ judge delta

const JudgeChart = ({ judges }: { judges: JudgeDelta[] }) => {
  const maxAbs = Math.max(0.5, ...judges.map((judge) => Math.abs(judge.delta)))

  return (
    <div>
      <div className="mb-2 flex justify-between text-xs text-pine-300" aria-hidden="true">
        <span>← Strengere</span>
        <span>Snillere →</span>
      </div>
      <ol className="flex flex-col gap-2">
        {judges.map((judge, index) => {
          const width = (Math.abs(judge.delta) / maxAbs) * 50
          const kind = judge.delta >= 0
          return (
            <li key={judge.participant.id} className="grid grid-cols-[6.5rem_1fr_2.75rem] items-center gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <Avatar participant={judge.participant} size="xs" />
                <span className="truncate">{judge.participant.name}</span>
              </span>
              <span aria-hidden="true" className="relative h-5">
                <span className="absolute inset-y-0 left-1/2 w-px bg-white/25" />
                <span
                  className={cn(
                    'absolute top-1/2 h-3 -translate-y-1/2 animate-grow-x',
                    kind ? 'left-1/2 origin-left rounded-r-full bg-gold-500' : 'right-1/2 origin-right rounded-l-full bg-berry-500',
                  )}
                  style={{ width: `${width}%`, ...delay(index * 120) }}
                />
              </span>
              <span className="text-right font-semibold tabular-nums">
                <span className="sr-only">{kind ? 'Over snittet med ' : 'Under snittet med '}</span>
                {formatSigned(judge.delta)}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// ------------------------------------------------------------ ABV scatter

const AbvScatter = ({ points }: { points: AbvPoint[] }) => {
  const width = 320
  const height = 220
  const pad = { top: 16, right: 16, bottom: 34, left: 32 }
  const abvs = points.map((point) => point.abv)
  const minX = Math.floor(Math.min(...abvs) - 0.5)
  const maxX = Math.ceil(Math.max(...abvs) + 0.5)
  const x = (abv: number) => pad.left + ((abv - minX) / (maxX - minX)) * (width - pad.left - pad.right)
  const y = (score: number) => pad.top + (1 - (score - 1) / 5) * (height - pad.top - pad.bottom)
  const r = correlation(points.map((point) => ({ x: point.abv, y: point.average })))
  const xTicks = Array.from({ length: maxX - minX + 1 }, (_, index) => minX + index).filter(
    (_, index, all) => all.length <= 8 || index % 2 === 0,
  )

  const verdict =
    r === null
      ? 'For lite data til å si noe.'
      : r > 0.4
        ? 'Ja! Jo sterkere, jo bedre likte gjengen den.'
        : r < -0.4
          ? 'Tvert imot: de svakere ølene gjorde det best.'
          : 'Ingen tydelig sammenheng. Det var smaken som avgjorde.'

  return (
    <figure>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-labelledby="abv-desc">
        <desc id="abv-desc">
          {points.map((point) => `${point.beer.name}: ${formatAbv(point.abv)}, snitt ${formatScore(point.average)}`).join('. ')}
        </desc>
        {[1, 2, 3, 4, 5, 6].map((score) => (
          <g key={score}>
            <line x1={pad.left} x2={width - pad.right} y1={y(score)} y2={y(score)} className="stroke-white/8" />
            <text x={pad.left - 10} y={y(score) + 4} textAnchor="end" className="fill-pine-300 text-[11px]">
              {score}
            </text>
          </g>
        ))}
        {xTicks.map((tick) => (
          <text key={tick} x={x(tick)} y={height - pad.bottom + 18} textAnchor="middle" className="fill-pine-300 text-[11px]">
            {tick} %
          </text>
        ))}
        {points.map((point, index) => (
          <g key={point.beer.id} className="origin-center animate-pop-in transform-fill" style={delay(index * 120)}>
            <title>{`${point.beer.name}: ${formatAbv(point.abv)}, snitt ${formatScore(point.average)}`}</title>
            <circle cx={x(point.abv)} cy={y(point.average)} r={11} className="fill-gold-400 stroke-pine-800" strokeWidth={2} />
            <text
              x={x(point.abv)}
              y={y(point.average) + 4}
              textAnchor="middle"
              className="fill-pine-950 text-[11px] font-bold"
            >
              {point.beer.position}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-3 rounded-xl bg-pine-950/50 px-4 py-3 text-sm">
        {verdict}
        {r !== null && <span className="ml-1 text-pine-300">(r = {formatSigned(r)})</span>}
      </figcaption>
      <BeerKey beers={points.map((point) => point.beer).sort((a, b) => a.position - b.position)} />
    </figure>
  )
}

// ------------------------------------------------------------ taste profile

const TasteProfile = ({ data, beers }: { data: TastingData; beers: Beer[] }) => {
  return (
    <ol className="flex flex-col gap-4">
      {beers.map((beer, index) => {
        const tags = topTags(data.ratings, 4, beer.id)
        return (
          <li key={beer.id}>
            <p className="text-sm font-medium">
              <span className="mr-1.5 font-display font-semibold text-gold-400">#{beer.position}</span>
              {beer.name}
            </p>
            {tags.length === 0 ? (
              <p className="mt-1 text-sm text-pine-300">Ingen stikkord.</p>
            ) : (
              <TopTags tags={tags} startDelay={index * 150} className="mt-2 justify-start" />
            )}
          </li>
        )
      })}
    </ol>
  )
}
