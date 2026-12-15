import { PANEL_SHEET_CLASS } from '@/components/phoneSheet'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { usePanelSide } from '../useIsDesktop.ts'
import { AddForm } from './AddForm.tsx'

type Props = {
  date: string
  mealName: string
  isOpen: boolean
  mealNames: string[]
  onClose: () => void
  onAdded: () => void
}

export function AddSheet({ date, mealName, isOpen, mealNames, onClose, onAdded }: Props) {
  const side = usePanelSide()

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side={side} className={PANEL_SHEET_CLASS}>
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg">Adicionar ao diário</SheetTitle>
          <SheetDescription>Busque o alimento, leia o código de barras ou digite os valores.</SheetDescription>
        </SheetHeader>
        <div className="px-4">
          <AddForm date={date} initialMeal={mealName} mealNames={mealNames} onAdded={onAdded} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
