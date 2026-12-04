import { describe, expect, it } from 'vitest'
import { squareCrop } from './pictureCrop.ts'

describe('squareCrop', () => {
  it('takes the center of a landscape photo', () => {
    expect(squareCrop(400, 300)).toEqual({ x: 50, y: 0, size: 300 })
  })

  it('takes the center of a portrait photo', () => {
    expect(squareCrop(300, 500)).toEqual({ x: 0, y: 100, size: 300 })
  })

  it('keeps a square photo whole', () => {
    expect(squareCrop(256, 256)).toEqual({ x: 0, y: 0, size: 256 })
  })
})
