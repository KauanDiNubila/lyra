import { useState, type ReactNode } from 'react'
import { PHONE_SHEET_CLASS } from '@/components/phoneSheet'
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
      <SheetContent side="bottom" className={PHONE_SHEET_CLASS}>
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg">Calendário</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <div className="px-4">{renderCalendar(() => setIsOpen(false))}</div>
      </SheetContent>
    </Sheet>
  )
}
