import { useSyncExternalStore } from 'react'

export const DESKTOP_QUERY = '(min-width: 48rem)'

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(DESKTOP_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(DESKTOP_QUERY).matches)
}

export function usePanelSide(): 'right' | 'bottom' {
  return useIsDesktop() ? 'right' : 'bottom'
}
