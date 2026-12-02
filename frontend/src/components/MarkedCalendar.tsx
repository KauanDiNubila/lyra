import { ptBR } from 'react-day-picker/locale'
import { Calendar } from '@/components/ui/calendar'
import { formatFullDate, formatMonth, toDate, toIsoDate } from '../diary/dates.ts'

type Props = {
  date: string
  month: Date
  onMonthChange: (month: Date) => void
  onChange: (date: string) => void
  complete: string[]
  partial?: string[]
  labels: { complete: string; partial?: string }
}

export function MarkedCalendar({ date, month, onMonthChange, onChange, complete, partial = [], labels }: Props) {
  return (
    <Calendar
      mode="single"
      required
      locale={ptBR}
      weekStartsOn={1}
      showOutsideDays={false}
      animate
      month={month}
      onMonthChange={onMonthChange}
      selected={toDate(date)}
      onSelect={(day) => onChange(toIsoDate(day))}
      formatters={{ formatCaption: formatMonth }}
      labels={{
        labelDayButton: (day, modifiers) =>
          [
            formatFullDate(toIsoDate(day)),
            modifiers.today && 'hoje',
            modifiers.complete && labels.complete,
            modifiers.partial && labels.partial,
          ]
            .filter(Boolean)
            .join(', '),
      }}
      modifiers={{ complete: complete.map(toDate), partial: partial.map(toDate) }}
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
      className="w-full rounded-xl border bg-card p-3 [--cell-size:--spacing(9)]"
    />
  )
}
