import { useEffect, useState } from 'react'

export const THEME_CHOICES = ['system', 'light', 'dark'] as const

export type ThemeChoice = (typeof THEME_CHOICES)[number]

const STORAGE_KEY = 'lyra-theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'

export function isThemeChoice(value: string | null): value is ThemeChoice {
  return THEME_CHOICES.some((choice) => choice === value)
}

export function readThemeChoice(): ThemeChoice {
  const stored = localStorage.getItem(STORAGE_KEY)
  return isThemeChoice(stored) ? stored : 'system'
}

export function isDark(choice: ThemeChoice, systemPrefersDark: boolean): boolean {
  return choice === 'dark' || (choice === 'system' && systemPrefersDark)
}

function applyTheme(choice: ThemeChoice) {
  const root = document.documentElement
  const dark = isDark(choice, window.matchMedia(DARK_QUERY).matches)
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
  const background = getComputedStyle(root).getPropertyValue('--background').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
}

export function useTheme(): { choice: ThemeChoice; choose: (choice: ThemeChoice) => void } {
  const [choice, setChoice] = useState<ThemeChoice>(readThemeChoice)

  useEffect(() => {
    applyTheme(choice)
    if (choice !== 'system') return
    const query = window.matchMedia(DARK_QUERY)
    const follow = () => applyTheme('system')
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [choice])

  function choose(next: ThemeChoice) {
    localStorage.setItem(STORAGE_KEY, next)
    setChoice(next)
  }

  return { choice, choose }
}
