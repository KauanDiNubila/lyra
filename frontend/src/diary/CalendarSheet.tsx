import { CalendarDays } from 'lucide-react'
import { DayPickerSheet } from '@/components/DayPickerSheet'
import { Button } from '@/components/ui/button'
import { DayCalendar } from './DayCalendar.tsx'
import type { DayStatus } from './diaryApi.ts'

type Props = {
  date: string
  statusOfDate: DayStatus | null
  onChange: (date: string) => void
}

export function CalendarSheet({ date, statusOfDate, onChange }: Props) {
  return (
    <DayPickerSheet
      trigger={
        <Button variant="outline" size="icon">
          <CalendarDays aria-hidden />
          <span className="sr-only">Abrir o calendário</span>
        </Button>
      }
      description="Escolha um dia. O ponto mostra os dias em que você marcou a dieta."
      renderCalendar={(close) => (
        <DayCalendar
          date={date}
          statusOfDate={statusOfDate}
          onChange={(day) => {
            onChange(day)
            close()
          }}
        />
      )}
    />
  )
}
