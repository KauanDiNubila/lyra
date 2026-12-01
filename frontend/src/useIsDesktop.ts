import { useSyncExternalStore } from 'react'

export const DESKTOP_QUERY = '(min-width: 48rem)'
export const WIDE_QUERY = '(min-width: 64rem)'

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
  )
}

export function useIsDesktop(): boolean {
  return useMediaQuery(DESKTOP_QUERY)
}

export function useIsWide(): boolean {
  return useMediaQuery(WIDE_QUERY)
}

export function usePanelSide(): 'right' | 'bottom' {
  return useIsDesktop() ? 'right' : 'bottom'
}
