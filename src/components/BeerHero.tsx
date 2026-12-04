import { beerMeta } from '../lib/format'
import type { Beer } from '../lib/types'
import { Eyebrow } from './Card'

interface BeerHeroProps {
  beer: Beer
  total: number
  /** Hide name and details (blind tasting before reveal). */
  hidden: boolean
}

/** Big presentation of the beer being tasted right now. */
export const BeerHero = ({ beer, total, hidden }: BeerHeroProps) => {
  const meta = beerMeta(beer)

  return (
    <div className="text-center">
      <Eyebrow>
        Øl {beer.position} av {total}
      </Eyebrow>
      <ol className="mt-3 flex justify-center gap-1.5" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <li
            key={index}
            className={
              index + 1 < beer.position
                ? 'h-1 w-5 rounded-full bg-gold-500/50'
                : index + 1 === beer.position
                  ? 'h-1 w-8 rounded-full bg-gold-400'
                  : 'h-1 w-5 rounded-full bg-white/10'
            }
          />
        ))}
      </ol>

      {hidden ? (
        <div className="mt-5" key="hidden">
          <h1 className="font-display text-7xl leading-none font-semibold tracking-tight text-gold-400">
            <span className="sr-only">Øl </span>№ {beer.position}
          </h1>
          <p className="mt-3 text-sm text-pine-300">Blindsmaking. Hva tror du det er?</p>
        </div>
      ) : (
        <div className="mt-5 animate-rise" key="shown">
          <h1 className="font-display text-4xl leading-[1.1] font-semibold tracking-tight text-balance">{beer.name}</h1>
          {meta && <p className="mt-2 text-sm text-pine-300">{meta}</p>}
        </div>
      )}
    </div>
  )
}
