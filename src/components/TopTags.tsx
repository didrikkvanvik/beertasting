import { cn } from '../lib/cn'
import type { TagCount } from '../lib/tags'

interface TopTagsProps {
  tags: readonly TagCount[]
  /** Delay before the first chip pops in, in ms. */
  startDelay?: number
  className?: string
}

/**
 * The most used tasting-note tags as gold chips with counts. The first chip is
 * the strongest; chips pop in one after another.
 */
export const TopTags = ({ tags, startDelay = 0, className }: TopTagsProps) => (
  <ul className={cn('flex flex-wrap justify-center gap-2', className)}>
    {tags.map((tag, index) => (
      <li
        key={tag.id}
        className={cn(
          'flex animate-pop-in items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium',
          index === 0 ? 'bg-gold-400 text-pine-950' : 'bg-gold-500/15 text-gold-300',
        )}
        // Staggered, data-driven delay has to be an inline style.
        style={{ animationDelay: `${startDelay + index * 120}ms` }}
      >
        {tag.label}
        <span className={cn('text-xs tabular-nums', index === 0 ? 'text-pine-950/70' : 'text-gold-300/70')}>
          <span className="sr-only">, valgt av </span>
          {tag.count}
        </span>
      </li>
    ))}
  </ul>
)
