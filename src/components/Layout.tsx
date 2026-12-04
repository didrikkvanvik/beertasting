import type { PropsWithChildren, ReactNode } from 'react'
import { Snowfall } from './Snowfall'

interface LayoutProps {
  /** Optional content on the right of the header, e.g. the participant name. */
  aside?: ReactNode
  /** Click handler for the title (used for the hidden admin login). */
  onTitleClick?: () => void
}

/** Mobile-first page shell with header and snow. */
export const Layout = ({ aside, onTitleClick, children }: PropsWithChildren<LayoutProps>) => (
  <div className="relative isolate mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
    <Snowfall />
    <header className="mb-8 flex h-10 items-center justify-between gap-3">
      {onTitleClick ? (
        <button type="button" onClick={onTitleClick} className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight select-none">
          <Star />
          Juleølsmaking
        </button>
      ) : (
        <p className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
          <Star />
          Juleølsmaking
        </p>
      )}
      {aside}
    </header>
    <main className="flex flex-1 flex-col gap-3">{children}</main>
  </div>
)

/** Centered status message (loading, errors, empty states). */
export const CenteredMessage = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center" role="status">
    <h1 className="font-display text-2xl font-semibold">{title}</h1>
    {children && <div className="max-w-sm text-pine-300">{children}</div>}
  </div>
)

/** Inline error, announced to screen readers. */
export const ErrorText = ({ error }: { error: Error | null }) =>
  error ? (
    <p role="alert" className="rounded-lg border border-berry-500/30 px-3 py-2 text-sm text-berry-400">
      {error.message}
    </p>
  ) : null

/** Small gold four-point star used as the logo mark. */
const Star = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-gold-400">
    <path d="M8 0c.5 4.2 3.8 7.5 8 8-4.2.5-7.5 3.8-8 8-.5-4.2-3.8-7.5-8-8 4.2-.5 7.5-3.8 8-8z" />
  </svg>
)
