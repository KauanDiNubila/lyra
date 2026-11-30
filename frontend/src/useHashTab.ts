import { useSyncExternalStore } from 'react'

export const TABS = ['hoje', 'plano', 'peso'] as const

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
