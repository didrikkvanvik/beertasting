/** One frame of a die roll: which face to show and for how long. */
export interface RollFrame {
  face: number
  /** Milliseconds this face stays up before the next one. */
  holdMs: number
}

/** Total length of the tumble before the die lands. */
export const ROLL_DURATION_MS = 1300

/**
 * Builds the faces a rolling die flashes through before it lands on `final`.
 * Faces change fast at first and slow down (ease-out), never repeat back to back,
 * and the last frame is always `final`. `random` is injectable for tests.
 */
export const rollFrames = (final: number, frameCount = 12, random: () => number = Math.random): RollFrame[] => {
  const target = Math.min(6, Math.max(1, Math.round(final)))
  const count = Math.max(1, Math.floor(frameCount))
  // Hold times grow quadratically; scale them so the tumble lasts ROLL_DURATION_MS.
  const weights = Array.from({ length: count }, (_, index) => 1 + ((index / Math.max(1, count - 1)) * 2.2) ** 2)
  const total = weights.reduce((sum, weight) => sum + weight, 0)

  const frames: RollFrame[] = []
  let previous = 0
  weights.forEach((weight, index) => {
    const isLast = index === count - 1
    let face = target
    if (!isLast) {
      // Pick among the five faces that differ from the previous one (and from the target on the second-to-last frame).
      const banned = new Set([previous, index === count - 2 ? target : 0])
      const options = [1, 2, 3, 4, 5, 6].filter((candidate) => !banned.has(candidate))
      face = options[Math.min(options.length - 1, Math.floor(random() * options.length))] ?? target
    }
    frames.push({ face, holdMs: Math.round((weight / total) * ROLL_DURATION_MS) })
    previous = face
  })
  return frames
}
