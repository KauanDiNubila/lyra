import { useState } from 'react'

export type Direction = 'next' | 'previous'

export const ENTER_CLASS: Record<Direction, string> = {
  next: 'enter-from-right',
  previous: 'enter-from-left',
}

export function useDirection(rank: number): Direction | null {
  const [shown, setShown] = useState<{ rank: number; direction: Direction | null }>({ rank, direction: null })
  if (shown.rank !== rank) {
    setShown({ rank, direction: rank > shown.rank ? 'next' : 'previous' })
  }
  return shown.direction
}
