import type { AdminActions } from '../../api/mutations'
import type { TastingData } from '../../api/queries'
import { Card } from '../../components/Card'
import { BlindToggle } from './AdminPanels'
import { BeerEditor } from './BeerEditor'
import { DecoyEditor } from './DecoyEditor'

interface BeerPageProps {
  data: TastingData
  actions: AdminActions
}

/** The admin's «Øl» tab: the evening's beers, blind tasting and decoys in one place. */
export const BeerPage = ({ data, actions }: BeerPageProps) => (
  <>
    <BeerEditor beers={data.beers} actions={actions} />
    <BlindToggle blind={data.session.blind} actions={actions} />
    {data.session.blind ? (
      <DecoyEditor decoys={data.decoys} actions={actions} />
    ) : (
      <Card className="text-sm text-pine-300">Lure øl til «Gjett ølen» kan legges inn når blindsmaking er på.</Card>
    )}
  </>
)
