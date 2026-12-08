import { useSyncExternalStore } from 'react'

export const TABS = ['hoje', 'resumo', 'plano', 'peso', 'perfil'] as const

export type Tab = (typeof TABS)[number]

function segmentsOf(hash: string): string[] {
  return hash.replace('#', '').split('/')
}

export function tabFromHash(hash: string): Tab {
  const [name] = segmentsOf(hash)
  return TABS.find((tab) => tab === name) ?? 'hoje'
}

export function subpageFromHash(hash: string): string | null {
  return segmentsOf(hash)[1] ?? null
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useHashTab(): Tab {
  return useSyncExternalStore(subscribe, () => tabFromHash(window.location.hash))
}

export function useHashSubpage(): string | null {
  return useSyncExternalStore(subscribe, () => subpageFromHash(window.location.hash))
}
