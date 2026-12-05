import { beerPhotoUrl } from '../lib/beerPhoto'
import { beerMeta } from '../lib/format'
import type { Beer } from '../lib/types'
import { Eyebrow } from './Card'
import { ZoomablePhoto } from './ZoomablePhoto'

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
        <div className="relative mt-5 perspective-[700px]" key="shown">
          {/* A soft gold flash behind the name as it flips into view. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 -inset-y-4 animate-glow rounded-full bg-gold-400/25 blur-2xl" />
          {beer.photo_path && (
            <ZoomablePhoto
              src={beerPhotoUrl(beer.photo_path)}
              alt={`Bilde av ${beer.name}`}
              className="relative mx-auto mb-4 w-fit max-w-[70%] animate-rise"
              imgClassName="max-h-56 w-auto rounded-2xl object-contain shadow-2xl ring-1 ring-gold-400/30"
            />
          )}
          <h1 className="relative origin-bottom animate-flip-in font-display text-4xl leading-[1.1] font-semibold tracking-tight text-balance">
            {beer.name}
          </h1>
          {meta && <p className="relative mt-2 animate-rise text-sm text-pine-300 [animation-delay:350ms]">{meta}</p>}
          {beer.description && (
            <p className="relative mx-auto mt-3 max-w-xs animate-rise text-sm text-snow/80 text-balance [animation-delay:500ms]">
              {beer.description}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
