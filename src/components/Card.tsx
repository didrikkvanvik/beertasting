import type { HTMLAttributes, PropsWithChildren } from 'react'
import { cn } from '../lib/cn'

type CardProps = PropsWithChildren<HTMLAttributes<HTMLElement>>

/** Frosted surface used for every content block. */
export const Card = ({ className, children, ...props }: CardProps) => (
  <section
    className={cn(
      'rounded-3xl border border-white/8 bg-pine-800/70 p-5 shadow-xl shadow-black/20 backdrop-blur-sm',
      className,
    )}
    {...props}
  >
    {children}
  </section>
)

/** Small uppercase label above a heading. */
export const Eyebrow = ({ className, children }: PropsWithChildren<{ className?: string }>) => (
  <p className={cn('text-xs font-semibold tracking-[0.2em] text-gold-400 uppercase', className)}>{children}</p>
)
