import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { DayPickerSheet } from '@/components/DayPickerSheet'
import { MarkedCalendar } from '@/components/MarkedCalendar'
import { Button } from '@/components/ui/button'
import { toDate, todayIso } from '../diary/dates.ts'
import { formatDate, formatShortDate } from './weightRules.ts'

type Props = {
  date: string
  loggedDates: string[]
  onChange: (date: string) => void
}

export function WeightDate({ date, loggedDates, onChange }: Props) {
  const label = date === todayIso() ? `Hoje, ${formatShortDate(date)}` : formatDate(date)

  return (
    <DayPickerSheet
      trigger={
        <Button type="button" variant="outline" className="h-11 w-full rounded-xl">
          <CalendarDays aria-hidden />
          {label}
        </Button>
      }
      description="Escolha o dia do peso. O ponto mostra os dias que já têm peso."
      renderCalendar={(close) => (
        <WeightMonth
          date={date}
          loggedDates={loggedDates}
          onChange={(day) => {
            onChange(day)
            close()
          }}
        />
      )}
    />
  )
}

function WeightMonth({ date, loggedDates, onChange }: Props) {
  const [month, setMonth] = useState(() => toDate(date))

  return (
    <MarkedCalendar
      date={date}
      month={month}
      onMonthChange={setMonth}
      onChange={onChange}
      complete={loggedDates}
      labels={{ complete: 'peso registrado' }}
    />
  )
}
