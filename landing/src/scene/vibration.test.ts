import { expect, test } from 'vitest'
import { advance, createVibration, MAX_AMPLITUDE, pluck } from './vibration.ts'

test('a pluck fades away', () => {
  const vibration = createVibration()
  pluck(vibration, 0.4, 0.3)
  expect(Math.abs(vibration[0].velocity)).toBeGreaterThan(1)
  advance(vibration, 8)
  vibration.forEach((mode) => {
    expect(Math.abs(mode.position)).toBeLessThan(0.001)
    expect(Math.abs(mode.velocity)).toBeLessThan(0.01)
  })
})

test('a new pluck does not move the string at once', () => {
  const vibration = createVibration()
  pluck(vibration, 0.4, 0.3)
  advance(vibration, 0.03)
  const positions = vibration.map((mode) => mode.position)
  pluck(vibration, 0.6, 0.3)
  expect(vibration.map((mode) => mode.position)).toEqual(positions)
})

test('repeated plucks stay within the limit', () => {
  const vibration = createVibration()
  for (let count = 0; count < 100; count++) {
    pluck(vibration, 0.5, 0.4)
    advance(vibration, 0.016)
    expect(Math.abs(vibration[0].position)).toBeLessThanOrEqual(MAX_AMPLITUDE)
  }
})

test('one long step gives the same result as many short ones', () => {
  const long = createVibration()
  const short = createVibration()
  pluck(long, 0.3, 0.3)
  pluck(short, 0.3, 0.3)
  advance(long, 1)
  for (let count = 0; count < 100; count++) advance(short, 0.01)
  expect(short[0].position).toBeCloseTo(long[0].position, 8)
})
