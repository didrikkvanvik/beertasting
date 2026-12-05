import type { AdminActions } from '../../api/mutations'
import type { TastingData } from '../../api/queries'
import { Card } from '../../components/Card'
import { BlindToggle } from './AdminPanels'
import { BeerEditor } from './BeerEditor'
import { DecoyEditor } from './DecoyEditor'

/** How far into the list the tasting has come: those beers must stay where they are. */
const lockedThrough = ({ session, beers }: TastingData): number => {
  if (session.status === 'lobby') return 0
  if (session.status === 'results') return beers.length
  return beers.find((beer) => beer.id === session.current_beer_id)?.position ?? 0
}

interface BeerPageProps {
  data: TastingData
  actions: AdminActions
}

/** The admin's «Øl» tab: the evening's beers, blind tasting and decoys in one place. */
export const BeerPage = ({ data, actions }: BeerPageProps) => (
  <>
    <BeerEditor beers={data.beers} actions={actions} lockedThrough={lockedThrough(data)} />
    <BlindToggle blind={data.session.blind} actions={actions} />
    {data.session.blind ? (
      <DecoyEditor decoys={data.decoys} actions={actions} />
    ) : (
      <Card className="text-sm text-pine-300">Lure øl til «Gjett ølen» kan legges inn når blindsmaking er på.</Card>
    )}
  </>
)
