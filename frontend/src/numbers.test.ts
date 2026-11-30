import { describe, expect, it } from 'vitest'
import { parseNumber } from './numbers.ts'

describe('parseNumber', () => {
  it.each([
    ['82.4', 82.4],
    [' 82 ', 82],
    ['0', 0],
    ['', null],
    ['   ', null],
    ['abc', null],
  ])('reads %j as %j', (text, value) => {
    expect(parseNumber(text)).toBe(value)
  })
})
