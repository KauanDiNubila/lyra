import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { DayCalendar } from './DayCalendar.tsx'
import type { DayStatus } from './diaryApi.ts'

type Props = {
  date: string
  statusOfDate: DayStatus | null
  isOpen: boolean
  onClose: () => void
  onChange: (date: string) => void
}

export function CalendarSheet({ date, statusOfDate, isOpen, onClose, onChange }: Props) {
  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        className="glass mx-auto max-w-lg rounded-t-3xl border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg">Calendário</SheetTitle>
          <SheetDescription>Escolha um dia. O ponto mostra os dias em que você marcou a dieta.</SheetDescription>
        </SheetHeader>
        <div className="px-4">
          <DayCalendar
            date={date}
            statusOfDate={statusOfDate}
            onChange={(day) => {
              onChange(day)
              onClose()
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  )
}
