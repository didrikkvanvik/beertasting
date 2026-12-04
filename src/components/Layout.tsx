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
    <header className="mb-6 flex items-center justify-between gap-3">
      {onTitleClick ? (
        <button type="button" onClick={onTitleClick} className="font-display text-xl font-bold tracking-tight select-none">
          <span aria-hidden="true">🍺 </span>Juleølsmaking
        </button>
      ) : (
        <p className="font-display text-xl font-bold tracking-tight">
          <span aria-hidden="true">🍺 </span>Juleølsmaking
        </p>
      )}
      {aside}
    </header>
    <main className="flex flex-1 flex-col gap-4">{children}</main>
  </div>
)

/** Centered status message (loading, errors, empty states). */
export const CenteredMessage = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center" role="status">
    <h1 className="font-display text-2xl font-bold">{title}</h1>
    {children && <div className="max-w-sm text-pine-300">{children}</div>}
  </div>
)

/** Inline error, announced to screen readers. */
export const ErrorText = ({ error }: { error: Error | null }) =>
  error ? (
    <p role="alert" className="rounded-xl bg-berry-500/15 px-3 py-2 text-sm text-berry-400">
      {error.message}
    </p>
  ) : null
