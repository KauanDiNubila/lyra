import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAsyncResource } from '../useAsyncResource.ts'
import { formatDayOfMonth, formatFullDate, formatWeekday, shiftDay, todayIso, weekOf } from './dates.ts'
import { fetchDayStatuses, type DayStatus } from './diaryApi.ts'

type Props = {
  date: string
  statusOfDate: DayStatus | null
  onChange: (date: string) => void
}

const STATUS_LABELS: Record<DayStatus, string | null> = {
  COMPLETE: 'dieta completa',
  PARTIAL: 'dieta em parte',
  NOT_MARKED: null,
}

export function DateStrip({ date, statusOfDate, onChange }: Props) {
  const today = todayIso()
  const week = weekOf(date)
  const { resource } = useAsyncResource(week[0], (signal) => fetchDayStatuses(week[0], week[6], signal))
  const statuses = resource.status === 'success' ? resource.data : []

  function statusOf(day: string): DayStatus {
    if (day === date && statusOfDate) return statusOfDate
    return statuses.find((entry) => entry.date === day)?.status ?? 'NOT_MARKED'
  }

  return (
    <nav aria-label="Dias" className="glass sticky top-[calc(env(safe-area-inset-top)+0.5rem)] z-5 md:top-4 flex items-center gap-1 rounded-2xl p-1.5">
      <Button variant="ghost" size="icon-lg" className="shrink-0 rounded-xl" onClick={() => onChange(shiftDay(date, -7))}>
        <ChevronLeft aria-hidden />
        <span className="sr-only">Semana anterior</span>
      </Button>
      <ol className="grid flex-1 grid-cols-7 gap-1">
        {week.map((day) => {
          const status = statusOf(day)
          return (
            <li key={day}>
              <button
                type="button"
                aria-current={day === date ? 'date' : undefined}
                aria-label={[formatFullDate(day), STATUS_LABELS[status]].filter(Boolean).join(', ')}
                onClick={() => onChange(day)}
                className="group flex w-full flex-col items-center gap-1 rounded-xl py-1.5 text-muted-foreground transition-colors hover:bg-muted aria-[current=date]:text-foreground"
              >
                <span aria-hidden className="text-[0.65rem] uppercase">
                  {formatWeekday(day)}
                </span>
                <span
                  aria-hidden
                  data-today={day === today}
                  className="flex size-8 items-center justify-center rounded-full text-sm tabular-nums transition-colors data-[today=true]:font-semibold data-[today=true]:ring-1 data-[today=true]:ring-foreground/30 group-aria-[current=date]:bg-accent group-aria-[current=date]:font-medium group-aria-[current=date]:text-accent-foreground group-aria-[current=date]:ring-0"
                >
                  {formatDayOfMonth(day)}
                </span>
                <span
                  aria-hidden
                  data-status={status}
                  className="size-1.5 rounded-full data-[status=COMPLETE]:bg-accent data-[status=COMPLETE]:ring-1 data-[status=COMPLETE]:ring-foreground/30 data-[status=PARTIAL]:bg-muted-foreground"
                />
              </button>
            </li>
          )
        })}
      </ol>
      <Button variant="ghost" size="icon-lg" className="shrink-0 rounded-xl" onClick={() => onChange(shiftDay(date, 7))}>
        <ChevronRight aria-hidden />
        <span className="sr-only">Próxima semana</span>
      </Button>
    </nav>
  )
}
