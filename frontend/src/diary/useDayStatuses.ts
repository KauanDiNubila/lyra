import { useAsyncResource } from '../useAsyncResource.ts'
import { fetchDayStatuses, type DayStatus } from './diaryApi.ts'

export function useDayStatuses(from: string, to: string, openDate: string, statusOfOpenDate: DayStatus | null) {
  const { resource } = useAsyncResource(from, (signal) => fetchDayStatuses(from, to, signal))
  const statuses = resource.status === 'success' ? resource.data : []

  function statusOf(day: string): DayStatus {
    if (day === openDate && statusOfOpenDate) return statusOfOpenDate
    return statuses.find((entry) => entry.date === day)?.status ?? 'NOT_MARKED'
  }

  function datesWith(status: DayStatus): string[] {
    return [...new Set([...statuses.map((entry) => entry.date), openDate])].filter((day) => statusOf(day) === status)
  }

  return { statusOf, datesWith, hasFailed: resource.status === 'error' }
}
