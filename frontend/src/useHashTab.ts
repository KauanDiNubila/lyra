import { useState, useSyncExternalStore } from 'react'

export const TABS = ['hoje', 'plano', 'peso', 'perfil'] as const

export type Tab = (typeof TABS)[number]

export function tabFromHash(hash: string): Tab {
  const name = hash.replace('#', '')
  return TABS.find((tab) => tab === name) ?? 'hoje'
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useHashTab(): Tab {
  return useSyncExternalStore(subscribe, () => tabFromHash(window.location.hash))
}

export type TabDirection = 'next' | 'previous' | null

export function useTabDirection(tab: Tab): TabDirection {
  const [shown, setShown] = useState<{ tab: Tab; direction: TabDirection }>({ tab, direction: null })
  if (shown.tab !== tab) {
    setShown({ tab, direction: TABS.indexOf(tab) > TABS.indexOf(shown.tab) ? 'next' : 'previous' })
  }
  return shown.direction
}
