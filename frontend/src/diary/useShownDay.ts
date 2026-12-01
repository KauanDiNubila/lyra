import { useState } from 'react'
import type { Resource } from '../useAsyncResource.ts'
import type { LoadedDay } from './useDiaryDay.ts'

export type ShownDay = {
  loaded: LoadedDay
  direction: 'previous' | 'next'
  revealKey: string
}

function revealKeyOf(loaded: LoadedDay): string {
  const isFilled = loaded.day.meals.length > 0
  return `${loaded.day.date}:${isFilled}`
}

export function useShownDay(day: Resource<LoadedDay>): ShownDay | null {
  const [shown, setShown] = useState<ShownDay | null>(null)

  if (day.status === 'success' && day.data !== shown?.loaded) {
    const isEarlier = shown !== null && day.data.day.date < shown.loaded.day.date
    setShown({ loaded: day.data, direction: isEarlier ? 'previous' : 'next', revealKey: revealKeyOf(day.data) })
  }

  return day.status === 'error' ? null : shown
}
