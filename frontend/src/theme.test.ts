import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import indexHtml from '../index.html?raw'
import { DARK_QUERY, isDark, readThemeChoice, STORAGE_KEY, useTheme } from './theme.ts'
import { setSystemDark, systemListenerCount } from './mediaQueryTestSupport.ts'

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

describe('the script that applies the theme before React', () => {
  it('reads the same key and query as the app', () => {
    expect(indexHtml).toContain(`localStorage.getItem('${STORAGE_KEY}')`)
    expect(indexHtml).toContain(`matchMedia('${DARK_QUERY}')`)
    expect(indexHtml).toContain("choice === 'dark' || (choice !== 'light'")
  })
})

describe('useTheme', () => {
  beforeEach(() => localStorage.clear())

  afterEach(() => document.documentElement.classList.remove('dark'))

  it('follows the system while the choice is system', () => {
    renderHook(() => useTheme())
    expect(document.documentElement).not.toHaveClass('dark')

    act(() => setSystemDark(true))

    expect(document.documentElement).toHaveClass('dark')
  })

  it('stops following the system after a manual choice', () => {
    const { result } = renderHook(() => useTheme())

    act(() => result.current.choose('light'))
    act(() => setSystemDark(true))

    expect(document.documentElement).not.toHaveClass('dark')
    expect(systemListenerCount()).toBe(0)
  })
})
