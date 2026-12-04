import type { HTMLAttributes, PropsWithChildren } from 'react'
import { cn } from '../lib/cn'

type CardProps = PropsWithChildren<HTMLAttributes<HTMLElement>>

/** Frosted surface used for every content block. */
export const Card = ({ className, children, ...props }: CardProps) => (
  <section
    className={cn(
      'rounded-2xl border border-white/6 bg-pine-800 p-5',
      className,
    )}
    {...props}
  >
    {children}
  </section>
)

/** Small uppercase label above a heading. */
export const Eyebrow = ({ className, children }: PropsWithChildren<{ className?: string }>) => (
  <p className={cn('text-xs font-medium tracking-[0.12em] text-gold-400 uppercase', className)}>{children}</p>
)
