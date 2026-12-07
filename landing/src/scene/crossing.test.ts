import { expect, test } from 'vitest'
import { crossingPlace, nearestPlace } from './crossing.ts'

const start = { x: 10, y: 0 }
const end = { x: 10, y: 100 }

test('a fast move across the string is a crossing', () => {
  expect(crossingPlace({ x: 0, y: 25 }, { x: 500, y: 25 }, start, end)).toBe(0.25)
})

test('a move that stops before the string is not a crossing', () => {
  expect(crossingPlace({ x: 0, y: 25 }, { x: 9, y: 25 }, start, end)).toBeNull()
})

test('a move along the string is not a crossing', () => {
  expect(crossingPlace({ x: 5, y: 0 }, { x: 5, y: 80 }, start, end)).toBeNull()
})

test('a tap beside the string knows its place and distance', () => {
  expect(nearestPlace({ x: 16, y: 50 }, start, end)).toEqual({ place: 0.5, distance: 6 })
})
