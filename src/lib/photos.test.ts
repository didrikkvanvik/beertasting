import { describe, expect, it } from 'vitest'
import { AVATAR_PHOTO, BEER_PHOTO, targetSize } from './photos'

describe('targetSize', () => {
  it('crops selfies to a square no bigger than the limit', () => {
    expect(targetSize(3000, 4000, AVATAR_PHOTO)).toEqual({ width: 256, height: 256 })
    expect(targetSize(200, 300, AVATAR_PHOTO)).toEqual({ width: 200, height: 200 })
  })

  it('keeps the shape of beer photos and scales by the longest side', () => {
    expect(targetSize(3000, 4000, BEER_PHOTO)).toEqual({ width: 675, height: 900 })
    expect(targetSize(4000, 3000, BEER_PHOTO)).toEqual({ width: 900, height: 675 })
  })

  it('never scales a small photo up', () => {
    expect(targetSize(600, 400, BEER_PHOTO)).toEqual({ width: 600, height: 400 })
  })
})
