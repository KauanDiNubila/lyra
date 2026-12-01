import { useState } from 'react'
import { ptBR } from 'react-day-picker/locale'
import { Calendar } from '@/components/ui/calendar'
import { formatFullDate, formatMonth, monthBounds, toDate, toIsoDate } from './dates.ts'
import { fetchDayStatuses, type DayStatus } from './diaryApi.ts'
import { useAsyncResource } from '../useAsyncResource.ts'

type Props = {
  date: string
  statusOfDate: DayStatus | null
  onChange: (date: string) => void
}

export function DayCalendar(props: Props) {
  return <MonthCalendar key={props.date.slice(0, 7)} {...props} />
}

function MonthCalendar({ date, statusOfDate, onChange }: Props) {
  const [month, setMonth] = useState(() => toDate(date))
  const { first, last } = monthBounds(month)
  const { resource } = useAsyncResource(first, (signal) => fetchDayStatuses(first, last, signal))
  const statuses = resource.status === 'success' ? resource.data : []

  function datesWith(status: DayStatus): Date[] {
    const others = statuses.filter((day) => day.date !== date && day.status === status).map((day) => toDate(day.date))
    const selectedStatus = statusOfDate ?? statuses.find((day) => day.date === date)?.status
    return selectedStatus === status ? [...others, toDate(date)] : others
  }

  return (
    <div className="flex flex-col gap-2">
      <Calendar
        mode="single"
        required
        locale={ptBR}
        weekStartsOn={1}
        showOutsideDays={false}
        animate
        month={month}
        onMonthChange={setMonth}
        selected={toDate(date)}
        onSelect={(day) => onChange(toIsoDate(day))}
        formatters={{ formatCaption: formatMonth }}
        labels={{
          labelDayButton: (day, modifiers) =>
            [
              formatFullDate(toIsoDate(day)),
              modifiers.today && 'hoje',
              modifiers.complete && 'dieta completa',
              modifiers.partial && 'dieta em parte',
            ]
              .filter(Boolean)
              .join(', '),
        }}
        modifiers={{ complete: datesWith('COMPLETE'), partial: datesWith('PARTIAL') }}
        modifiersClassNames={{
          complete: 'after:bg-accent after:ring-1 after:ring-foreground/30',
          partial: 'after:bg-muted-foreground',
        }}
        classNames={{
          day: 'relative flex-1 p-0 pb-2 text-center after:absolute after:bottom-0 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-full',
          today: '[&_button]:ring-1 [&_button]:ring-foreground/40',
          weeks_before_enter: 'calendar-enter-from-left',
          weeks_after_enter: 'calendar-enter-from-right',
          weeks_before_exit: 'calendar-exit-to-right',
          weeks_after_exit: 'calendar-exit-to-left',
          caption_before_enter: 'calendar-fade-in',
          caption_after_enter: 'calendar-fade-in',
          caption_before_exit: 'calendar-fade-out',
          caption_after_exit: 'calendar-fade-out',
        }}
        className="w-full rounded-xl border bg-card p-3 [--cell-size:--spacing(9)] [&_td_button]:mx-auto [&_td_button]:size-(--cell-size) [&_td_button]:aspect-auto [&_td_button]:rounded-full [&_[data-selected-single=true]]:bg-foreground [&_[data-selected-single=true]]:text-background"
      />
      {resource.status === 'error' && (
        <p role="status" className="px-1 text-xs text-muted-foreground">
          Não foi possível carregar as marcas do mês.
        </p>
      )}
    </div>
  )
}
