import type { CSSProperties } from 'react'

/** Deterministic pseudo-random numbers so the layout is stable between renders. */
const seeded = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

const FLAKES = Array.from({ length: 16 }, (_, index) => ({
  id: index,
  // Per-flake random values have to be inline styles; they cannot be static classes.
  style: {
    left: `${seeded(index) * 100}%`,
    fontSize: `${0.4 + seeded(index + 100) * 0.5}rem`,
    animationDuration: `${20 + seeded(index + 200) * 20}s`,
    animationDelay: `-${seeded(index + 300) * 24}s`,
    opacity: 0.15 + seeded(index + 400) * 0.3,
    '--drift': `${(seeded(index + 500) - 0.5) * 120}px`,
  } as CSSProperties,
}))

/** Decorative falling snow behind the content. Hidden for reduced-motion users. */
export const Snowfall = () => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
    {FLAKES.map((flake) => (
      <span key={flake.id} className="snowflake" style={flake.style}>
        ❄
      </span>
    ))}
  </div>
)
