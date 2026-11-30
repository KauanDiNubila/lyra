import { beforeEach, describe, expect, it } from 'vitest'
import { isDark, readThemeChoice } from './theme.ts'

describe('isDark', () => {
  it('follows the system only when the choice is system', () => {
    expect(isDark('system', true)).toBe(true)
    expect(isDark('system', false)).toBe(false)
    expect(isDark('dark', false)).toBe(true)
    expect(isDark('light', true)).toBe(false)
  })
})

describe('readThemeChoice', () => {
  beforeEach(() => localStorage.clear())

  it('starts on the system choice and ignores an unknown value', () => {
    expect(readThemeChoice()).toBe('system')
    localStorage.setItem('lyra-theme', 'sepia')
    expect(readThemeChoice()).toBe('system')
    localStorage.setItem('lyra-theme', 'dark')
    expect(readThemeChoice()).toBe('dark')
  })
})
