import { Avatar } from '../../components/Avatar'
import { Card } from '../../components/Card'
import { buddyLine, findBuddies, nemesisLine, type TasteMatch } from '../../lib/buddies'
import { useCountUpWhen } from '../../lib/useCountUp'
import { useInView } from '../../lib/useInView'

interface TasteBuddyCardProps {
  participantId: string
  matches: readonly TasteMatch[]
}

/**
 * A guest's personal taste buddy (most alike ratings) and taste nemesis (least alike).
 * Renders nothing when the guest shared too few beers with anyone.
 */
export const TasteBuddyCard = ({ participantId, matches }: TasteBuddyCardProps) => {
  const { ref, inView } = useInView<HTMLDivElement>(0.3)
  const buddies = findBuddies(participantId, matches)
  const percent = useCountUpWhen(buddies?.buddy.percent ?? 0, inView, 1300)
  if (!buddies) return null

  const { buddy, nemesis } = buddies
  const facts = [
    buddy.identical > 0 && `Helt like på ${buddy.identical} av ${buddy.shared} øl`,
    buddy.sharedTags[0] && `Begge kjente ${buddy.sharedTags.slice(0, 2).join(' og ').toLowerCase()}`,
  ].filter((fact): fact is string => Boolean(fact))

  return (
    <Card aria-labelledby="buddy-title" className="animate-rise overflow-hidden p-0">
      <div ref={ref} className="on-view px-5 pt-6 pb-5 text-center" data-inview={inView || undefined}>
        <h2 id="buddy-title" className="text-xs font-medium tracking-[0.12em] text-gold-400 uppercase">
          Din smaksbuddy
        </h2>
        <div className="relative mx-auto mt-5 flex w-fit items-center" aria-hidden="true">
          <Avatar participant={buddy.a} size="xl" className="animate-meet-left ring-4 ring-pine-800" />
          <Avatar participant={buddy.b} size="xl" className="-ml-5 animate-meet-right ring-4 ring-pine-800" />
          <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 animate-pop-in rounded-full bg-gold-400 px-3 py-1 font-display text-lg font-semibold text-pine-950 tabular-nums shadow-lg [animation-delay:700ms]">
            {Math.round(percent)} %
          </span>
        </div>
        <p className="mt-7 font-display text-3xl leading-tight font-semibold tracking-tight">{buddy.b.name}</p>
        <p className="sr-only">{buddy.percent} prosent match.</p>
        <p className="mt-1 text-sm text-pine-300 text-balance">{buddyLine(buddy.percent)}</p>
        {facts.length > 0 && (
          <ul className="mt-4 flex flex-wrap justify-center gap-1.5">
            {facts.map((fact) => (
              <li key={fact} className="rounded-full bg-pine-950/50 px-3 py-1 text-xs text-snow">
                {fact}
              </li>
            ))}
          </ul>
        )}
      </div>
      {nemesis && <NemesisRow match={nemesis} />}
    </Card>
  )
}

const NemesisRow = ({ match }: { match: TasteMatch }) => (
  <div className="flex items-center gap-3 border-t border-white/6 bg-pine-900/50 px-5 py-4">
    <Avatar participant={match.b} size="md" />
    <div className="min-w-0 flex-1">
      <p className="text-[11px] font-medium tracking-[0.14em] text-pine-300 uppercase">Smaksmotpol</p>
      <p className="truncate font-semibold">{match.b.name}</p>
      <p className="text-xs text-pine-300">{nemesisLine(match.percent)}</p>
    </div>
    <p className="text-right">
      <span className="block font-display text-xl font-semibold text-berry-400 tabular-nums">{match.percent} %</span>
      <span className="block text-xs text-pine-300">match</span>
    </p>
  </div>
)
