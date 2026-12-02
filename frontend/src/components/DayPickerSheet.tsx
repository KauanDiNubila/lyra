import { useState, type ReactNode } from 'react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

type Props = {
  trigger: ReactNode
  description: string
  renderCalendar: (close: () => void) => ReactNode
}

export function DayPickerSheet({ trigger, description, renderCalendar }: Props) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent
        side="bottom"
        className="glass mx-auto max-w-lg rounded-t-3xl border-0 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)] pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg">Calendário</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <div className="px-4">{renderCalendar(() => setIsOpen(false))}</div>
      </SheetContent>
    </Sheet>
  )
}
