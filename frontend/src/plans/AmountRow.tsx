import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { unitLabels } from '../foods/formatNutrients.ts'
import { MeasurePicker } from '../foods/MeasurePicker.tsx'
import { MeasureWeight } from '../foods/MeasureWeight.tsx'
import { useMeasuredAmount } from '../foods/useMeasuredAmount.ts'
import type { AlternativeDraft } from './planDraft.ts'

type AmountRowProps = {
  draft: AlternativeDraft
  prefix?: string
  onChange: (change: Partial<AlternativeDraft>) => void
  onRemove: () => void
}

export function AmountRow({ draft, prefix, onChange, onRemove }: AmountRowProps) {
  const { amount, measure, countText, typeCount, changeMeasure } = useMeasuredAmount(draft.amount, draft.measure, (amount, measure) =>
    onChange({ amount, measure }),
  )
  const label = measure ? measure.pluralName : unitLabels[draft.unit]
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex basis-full items-center gap-2">
        <p className="min-w-0 flex-1 text-sm">
          {prefix && <span className="mr-2 text-xs text-muted-foreground">{prefix}</span>}
          {draft.foodName}
        </p>
        <Button type="button" variant="ghost" size="icon-lg" aria-label={`Remover ${draft.foodName}`} onClick={onRemove}>
          <X aria-hidden />
        </Button>
      </div>
      <Input
        aria-label={`Quantidade de ${draft.foodName} (${label})`}
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        className="w-20"
        value={countText}
        onFocus={(event) => event.target.select()}
        onChange={(event) => typeCount(event.target.value)}
      />
      <MeasurePicker
        foodId={draft.foodId}
        foodName={draft.foodName}
        unit={draft.unit}
        value={measure}
        onChange={changeMeasure}
      />
      <MeasureWeight amount={amount} unit={draft.unit} measure={measure} />
    </div>
  )
}
