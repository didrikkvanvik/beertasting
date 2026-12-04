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
                ? 'h-1.5 w-6 rounded-full bg-gold-500/60'
                : index + 1 === beer.position
                  ? 'h-1.5 w-10 rounded-full bg-gold-400'
                  : 'h-1.5 w-6 rounded-full bg-white/10'
            }
          />
        ))}
      </ol>

      {hidden ? (
        <div className="mt-6" key="hidden">
          <div className="mx-auto grid size-28 place-items-center rounded-full bg-berry-500/20 font-display text-6xl font-black text-berry-400 ring-1 ring-berry-500/40">
            ?
          </div>
          <h1 className="mt-4 font-display text-4xl font-black">Øl #{beer.position}</h1>
          <p className="mt-1 text-pine-300">Blindsmaking. Hva tror du det er?</p>
        </div>
      ) : (
        <div className="mt-6 animate-rise" key="shown">
          <h1 className="font-display text-4xl leading-tight font-black text-balance">{beer.name}</h1>
          {meta && <p className="mt-2 text-pine-300">{meta}</p>}
        </div>
      )}
    </div>
  )
}
