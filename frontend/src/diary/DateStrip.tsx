import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDayOfMonth, formatFullDate, formatWeekday, shiftDay, todayIso, weekOf } from './dates.ts'

type Props = {
  date: string
  onChange: (date: string) => void
}

export function DateStrip({ date, onChange }: Props) {
  const today = todayIso()

  return (
    <nav aria-label="Dias" className="glass sticky top-16 z-5 md:top-4 flex items-center gap-1 rounded-2xl p-1.5 lg:hidden">
      <Button variant="ghost" size="icon-lg" className="shrink-0 rounded-xl" onClick={() => onChange(shiftDay(date, -7))}>
        <ChevronLeft aria-hidden />
        <span className="sr-only">Semana anterior</span>
      </Button>
      <ol className="grid flex-1 grid-cols-7 gap-1">
        {weekOf(date).map((day) => (
          <li key={day}>
            <button
              type="button"
              aria-current={day === date ? 'date' : undefined}
              aria-label={formatFullDate(day)}
              onClick={() => onChange(day)}
              data-today={day === today}
              className="flex w-full flex-col items-center gap-0.5 rounded-xl py-1.5 text-muted-foreground transition-colors hover:bg-muted aria-[current=date]:bg-accent aria-[current=date]:text-accent-foreground data-[today=true]:font-semibold data-[today=true]:underline data-[today=true]:underline-offset-4"
            >
              <span aria-hidden className="text-[0.65rem] uppercase">
                {formatWeekday(day)}
              </span>
              <span aria-hidden className="text-sm">
                {formatDayOfMonth(day)}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <Button variant="ghost" size="icon-lg" className="shrink-0 rounded-xl" onClick={() => onChange(shiftDay(date, 7))}>
        <ChevronRight aria-hidden />
        <span className="sr-only">Próxima semana</span>
      </Button>
    </nav>
  )
}
