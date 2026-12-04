import type { TastingData } from '../../api/queries'
import { Avatar } from '../../components/Avatar'
import { Card, Eyebrow } from '../../components/Card'
import { Die } from '../../components/Die'
import { computeAwards, computeBeerStats } from '../../lib/awards'
import { beerMeta, formatScore } from '../../lib/format'
import { computeTasteMatches } from '../../lib/buddies'
import { computeBeerSpread } from '../../lib/stats'
import { AwardCard } from './AwardCard'
import { cn } from '../../lib/cn'
import { StatsSection } from './StatsSection'
import { TasteBuddyCard } from './TasteBuddyCard'
import { useCountUpWhen } from '../../lib/useCountUp'
import { useInView } from '../../lib/useInView'

interface ResultsViewProps {
  data: TastingData
  /** The guest viewing, for their personal taste-buddy card. Left out for the admin. */
  participantId?: string
}

/**
 * Award ceremony. Awards appear one at a time as the admin reveals them; the full
 * leaderboard shows once everything is out.
 */
export const ResultsView = ({ data, participantId }: ResultsViewProps) => {
  const awards = computeAwards(data.beers, data.participants, data.ratings, data.guesses)
  const revealedCount = Math.min(data.session.awards_revealed, awards.length)
  const allRevealed = revealedCount >= awards.length
  // Newest award on top, so it's the first thing people see.
  const visible = awards.slice(0, revealedCount).reverse()
  const ranking = computeBeerSpread(data.beers, data.ratings)

  return (
    <div className="flex flex-col gap-4">
      <div className="text-center animate-rise">
        <Eyebrow>Prisutdeling</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-semibold">Kveldens kåringer</h1>
      </div>

      {awards.length === 0 && (
        <Card className="text-center text-pine-300">Ingen terningkast å kåre ennå.</Card>
      )}

      {!allRevealed && (
        <Card className="border-dashed bg-transparent py-6 text-center" aria-live="polite">
          <p className="text-[11px] font-medium tracking-[0.14em] text-pine-300 uppercase">
            {revealedCount === 0 ? 'Straks i gang' : 'Neste kåring'}
          </p>
          <p className="mt-1 font-display text-5xl font-semibold tracking-tight tabular-nums">
            {Math.min(revealedCount + 1, awards.length)}
            <span className="text-pine-300/60"> / {awards.length}</span>
          </p>
          <ol className="mt-4 flex justify-center gap-1.5" aria-hidden="true">
            {awards.map((award, index) => (
              <li
                key={award.id}
                className={cn(
                  'h-1 rounded-full transition-all',
                  index < revealedCount ? 'w-5 bg-gold-400' : index === revealedCount ? 'w-8 bg-gold-400/40 motion-safe:animate-pulse' : 'w-5 bg-white/10',
                )}
              />
            ))}
          </ol>
        </Card>
      )}

      <ol className="flex flex-col gap-3" aria-label="Avslørte kåringer">
        {visible.map((award, index) => (
          <li key={award.id}>
            <AwardCard award={award} isNew={index === 0} ranking={ranking} />
          </li>
        ))}
      </ol>

      {allRevealed && awards.length > 0 && (
        <>
          {participantId && (
            <TasteBuddyCard
              participantId={participantId}
              matches={computeTasteMatches(data.participants, data.ratings, data.beers.length)}
            />
          )}
          <Leaderboard data={data} />
          <StatsSection data={data} />
        </>
      )}
    </div>
  )
}

const Leaderboard = ({ data }: { data: TastingData }) => {
  const stats = computeBeerStats(data.beers, data.ratings).sort(
    (a, b) => (b.average ?? -1) - (a.average ?? -1),
  )
  const { ref, inView } = useInView<HTMLOListElement>(0.15)
  const personOf = (participantId: string) =>
    data.participants.find((participant) => participant.id === participantId) ?? { name: 'Ukjent', avatar_path: null }

  return (
    <Card aria-labelledby="leaderboard-title" className="animate-rise">
      <h2 id="leaderboard-title" className="text-base font-semibold">
        Totalliste
      </h2>
      {/* Rows slide in from last place up to the winner. */}
      <ol ref={ref} className="on-view mt-4 flex flex-col gap-2" data-inview={inView || undefined}>
        {stats.map((stat, index) => {
          const comments = data.ratings.filter((rating) => rating.beer_id === stat.beer.id && rating.comment)
          const meta = beerMeta(stat.beer)
          return (
            <li
              key={stat.beer.id}
              className={cn('animate-rise rounded-xl bg-pine-950/50', index === 0 && 'ring-1 ring-gold-500/40')}
              style={{ animationDelay: `${(stats.length - 1 - index) * 160}ms` }}
            >
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
                  <span className={cn('w-6 text-center font-display text-lg font-semibold', index === 0 ? 'text-gold-400' : 'text-pine-300')}>
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{stat.beer.name}</span>
                    {meta && <span className="block truncate text-xs text-pine-300">{meta}</span>}
                  </span>
                  <span className="text-right">
                    <span className="block font-display text-xl font-semibold text-gold-400 tabular-nums">
                      {stat.average === null ? '–' : <CountUpScore value={stat.average} start={inView} />}
                    </span>
                    <span className="block text-xs text-pine-300">{stat.count} stemmer</span>
                  </span>
                  <span aria-hidden="true" className="text-pine-300 transition group-open:rotate-180">
                    ▾
                  </span>
                </summary>
                <div className="border-t border-white/5 px-3 pt-2 pb-3">
                  {comments.length === 0 ? (
                    <p className="text-sm text-pine-300">Ingen kommentarer.</p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {comments.map((rating) => (
                        <li key={rating.participant_id} className="flex gap-2 text-sm">
                          <Avatar participant={personOf(rating.participant_id)} size="xs" />
                          <Die value={rating.score} className="size-6" />
                          <p>
                            <span className="sr-only">Terningkast {rating.score}. </span>
                            <span className="font-semibold">{personOf(rating.participant_id).name}:</span>{' '}
                            <span className="text-pine-300">{rating.comment}</span>
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

const CountUpScore = ({ value, start }: { value: number; start: boolean }) => (
  <>{formatScore(useCountUpWhen(value, start, 1400))}</>
)
