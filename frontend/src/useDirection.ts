import { useState } from 'react'

export type Direction = 'next' | 'previous'

export function useDirection(rank: number): Direction | null {
  const [shown, setShown] = useState<{ rank: number; direction: Direction | null }>({ rank, direction: null })
  if (shown.rank !== rank) {
    setShown({ rank, direction: rank > shown.rank ? 'next' : 'previous' })
  }
  return shown.direction
}
