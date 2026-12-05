import type { TastingData } from '../../api/queries'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'

interface RatingsOverviewCardProps {
  data: TastingData
  onOpen: () => void
}

/** Entry point in «Styring» to the full ratings overview. */
export const RatingsOverviewCard = ({ data, onOpen }: RatingsOverviewCardProps) => {
  const comments = data.ratings.filter((rating) => rating.comment).length

  return (
    <Card className="flex items-center gap-4" aria-labelledby="ratings-overview-title">
      <div className="min-w-0 flex-1">
        <h2 id="ratings-overview-title" className="text-base font-semibold">
          Vurderinger så langt
        </h2>
        <p className="mt-0.5 text-sm text-pine-300">
          {data.ratings.length} terningkast · {comments} {comments === 1 ? 'beskrivelse' : 'beskrivelser'}. Se alt og rett opp feil.
        </p>
      </div>
      <Button variant="secondary" size="sm" onClick={onOpen}>
        Åpne
      </Button>
    </Card>
  )
}
