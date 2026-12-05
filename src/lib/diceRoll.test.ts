import { describe, expect, it } from 'vitest'
import { ROLL_DURATION_MS, rollFrames } from './diceRoll'

/** Deterministic pseudo-random sequence for repeatable tests. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

describe('rollFrames', () => {
  it('always lands on the rounded target', () => {
    for (const value of [1, 2.4, 3.5, 4.49, 6]) {
      const frames = rollFrames(value, 12, seeded(7))
      expect(frames.at(-1)?.face).toBe(Math.round(value))
    }
  })

  it('clamps out-of-range values to a real face', () => {
    expect(rollFrames(0).at(-1)?.face).toBe(1)
    expect(rollFrames(9).at(-1)?.face).toBe(6)
  })

  it('never shows the same face twice in a row, and only valid faces', () => {
    for (let seed = 1; seed < 50; seed++) {
      const frames = rollFrames((seed % 6) + 1, 12, seeded(seed))
      frames.forEach((frame, index) => {
        expect(frame.face).toBeGreaterThanOrEqual(1)
        expect(frame.face).toBeLessThanOrEqual(6)
        if (index > 0) expect(frame.face).not.toBe(frames[index - 1]?.face)
      })
    }
  })

  it('slows down towards the end and lasts about the roll duration', () => {
    const frames = rollFrames(5, 12, seeded(3))
    expect(frames).toHaveLength(12)
    expect(frames[0]?.holdMs).toBeLessThan(frames.at(-2)?.holdMs ?? 0)
    const total = frames.reduce((sum, frame) => sum + frame.holdMs, 0)
    expect(Math.abs(total - ROLL_DURATION_MS)).toBeLessThanOrEqual(12)
  })

  it('handles random() returning exactly 1', () => {
    const frames = rollFrames(3, 6, () => 0.9999999)
    expect(frames.every((frame) => frame.face >= 1 && frame.face <= 6)).toBe(true)
  })
})
