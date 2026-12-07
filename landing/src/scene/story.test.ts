import { expect, test } from 'vitest'
import { changeAmount, labelAmount, momentAt } from './story.ts'

const tops = [0, 1000, 1800, 2800]

test('each section top is a whole moment', () => {
  expect(tops.map((top) => momentAt(top, tops))).toEqual([0, 1, 2, 3])
})

test('the moment moves between two sections of any height', () => {
  expect(momentAt(500, tops)).toBe(0.5)
  expect(momentAt(1400, tops)).toBe(1.5)
})

test('the moment stays between the first and the last', () => {
  expect(momentAt(-80, tops)).toBe(0)
  expect(momentAt(9000, tops)).toBe(3)
})

test('the change shows only from the third to the fourth moment', () => {
  expect([0, 1, 2, 3, 4].map(changeAmount)).toEqual([0, 0, 1, 1, 0])
})

test('the labels enter one by one and are all shown on the second moment', () => {
  expect(labelAmount(0.7, 0)).toBeGreaterThan(labelAmount(0.7, 2))
  expect([0, 1, 2, 3, 4].map((index) => labelAmount(1, index))).toEqual([1, 1, 1, 1, 1])
})

test('no label is left on the other moments', () => {
  expect([0, 2, 3, 4].map((moment) => labelAmount(moment, 0))).toEqual([0, 0, 0, 0])
})
