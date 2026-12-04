import type { TastingData } from '../../api/queries'
import { Avatar } from '../../components/Avatar'
import { Card, Eyebrow } from '../../components/Card'
import { Die } from '../../components/Die'
import { computeAwards, computeBeerStats, type Award } from '../../lib/awards'
import { beerMeta, formatScore, joinNames } from '../../lib/format'
import { cn } from '../../lib/cn'
import { StatsSection } from './StatsSection'

interface ResultsViewProps {
  data: TastingData
}

/**
 * Award ceremony. Awards appear one at a time as the admin reveals them; the full
 * leaderboard shows once everything is out.
 */
export const ResultsView = ({ data }: ResultsViewProps) => {
  const awards = computeAwards(data.beers, data.participants, data.ratings)
  const revealedCount = Math.min(data.session.awards_revealed, awards.length)
  const allRevealed = revealedCount >= awards.length
  // Newest award on top, so it's the first thing people see.
  const visible = awards.slice(0, revealedCount).reverse()

  return (
    <div className="flex flex-col gap-4">
      <div className="text-center animate-rise">
        <Eyebrow>Prisutdeling</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-black">Kveldens kåringer</h1>
      </div>

      {awards.length === 0 && (
        <Card className="text-center text-pine-300">Ingen terningkast å kåre ennå.</Card>
      )}

      {!allRevealed && (
        <Card className="border-dashed text-center" aria-live="polite">
          <p className="text-4xl motion-safe:animate-bounce" aria-hidden="true">
            🥁
          </p>
          <p className="mt-2 font-display text-lg font-bold">
            {revealedCount === 0 ? 'Prisutdelingen starter straks …' : 'Neste kåring kommer …'}
          </p>
          <p className="text-sm text-pine-300">
            {revealedCount} av {awards.length} avslørt
          </p>
        </Card>
      )}

      <ol className="flex flex-col gap-4" aria-label="Avslørte kåringer">
        {visible.map((award, index) => (
          <li key={award.id}>
            <AwardCard award={award} highlight={index === 0} />
          </li>
        ))}
      </ol>

      {allRevealed && awards.length > 0 && (
        <>
          <Leaderboard data={data} />
          <StatsSection data={data} />
        </>
      )}
    </div>
  )
}

const AwardCard = ({ award, highlight }: { award: Award; highlight: boolean }) => {
  const isWinner = award.id === 'best-beer'
  return (
    <Card
      className={cn(
        'animate-rise text-center',
        isWinner && 'border-gold-500/60 bg-gradient-to-b from-gold-500/25 to-pine-800/80',
        highlight && !isWinner && 'border-gold-500/30',
      )}
    >
      {award.people ? (
        <div className="flex items-end justify-center">
          {award.people.map((person) => (
            <Avatar key={person.id} participant={person} size="xl" className="-mx-2 ring-4" />
          ))}
          <span className="-ml-6 text-4xl" aria-hidden="true">
            {award.emoji}
          </span>
        </div>
      ) : (
        <p className={cn('text-5xl', isWinner && 'text-7xl')} aria-hidden="true">
          {award.emoji}
        </p>
      )}
      <h2 className="mt-2 text-sm font-semibold tracking-[0.2em] text-gold-400 uppercase">{award.title}</h2>
      <p className={cn('mt-2 font-display font-black text-balance', isWinner ? 'text-4xl' : 'text-3xl')}>
        {joinNames(award.winners)}
      </p>
      <p className="mt-2 text-pine-300">{award.description}</p>
      <p className="mt-3 inline-block rounded-full bg-white/8 px-3 py-1 text-sm">{award.detail}</p>
    </Card>
  )
}

const Leaderboard = ({ data }: { data: TastingData }) => {
  const stats = computeBeerStats(data.beers, data.ratings).sort(
    (a, b) => (b.average ?? -1) - (a.average ?? -1),
  )
  const personOf = (participantId: string) =>
    data.participants.find((participant) => participant.id === participantId) ?? { name: 'Ukjent', avatar_path: null }

  return (
    <Card aria-labelledby="leaderboard-title" className="animate-rise">
      <h2 id="leaderboard-title" className="font-display text-xl font-bold">
        Totalliste
      </h2>
      <ol className="mt-4 flex flex-col gap-2">
        {stats.map((stat, index) => {
          const comments = data.ratings.filter((rating) => rating.beer_id === stat.beer.id && rating.comment)
          const meta = beerMeta(stat.beer)
          return (
            <li key={stat.beer.id} className="rounded-2xl bg-pine-950/50">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
                  <span className="w-6 text-center font-display text-lg font-black text-pine-300">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{stat.beer.name}</span>
                    {meta && <span className="block truncate text-xs text-pine-300">{meta}</span>}
                  </span>
                  <span className="text-right">
                    <span className="block font-display text-xl font-black text-gold-400">
                      {stat.average === null ? '–' : formatScore(stat.average)}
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
