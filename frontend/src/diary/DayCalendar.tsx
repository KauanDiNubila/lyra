import { useState } from 'react'
import { MarkedCalendar } from '@/components/MarkedCalendar'
import { monthBounds, toDate } from './dates.ts'
import type { DayStatus } from './diaryApi.ts'
import { useDayStatuses } from './useDayStatuses.ts'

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
  const { datesWith, hasFailed } = useDayStatuses(first, last, date, statusOfDate)

  return (
    <div className="flex flex-col gap-2">
      <MarkedCalendar
        date={date}
        month={month}
        onMonthChange={setMonth}
        onChange={onChange}
        complete={datesWith('COMPLETE')}
        partial={datesWith('PARTIAL')}
        labels={{ complete: 'dieta completa', partial: 'dieta em parte' }}
      />
      {hasFailed && (
        <p role="status" className="px-1 text-xs text-muted-foreground">
          Não foi possível carregar as marcas do mês.
        </p>
      )}
    </div>
  )
}
