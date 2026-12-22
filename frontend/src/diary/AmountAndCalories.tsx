import type { Measure, Quantity } from '../foods/foodApi.ts'
import { formatKcal, formatMeasureCount, formatReference } from '../foods/formatNutrients.ts'

type Props = {
  quantity: Quantity
  measure: Measure | null | undefined
  kcal: number
}

export function AmountAndCalories({ quantity, measure, kcal }: Props) {
  const amountLabel = formatReference(quantity)
  const measureCountLabel = measure ? formatMeasureCount(quantity, measure) : null

  return (
    <span className="flex min-w-0 flex-col items-end gap-0.5 text-right tabular-nums">
      <span className="text-base font-semibold">{measureCountLabel ?? amountLabel}</span>
      <span className="text-xs text-muted-foreground">
        {measureCountLabel && `${amountLabel} · `}
        {formatKcal(kcal)}
      </span>
    </span>
  )
}
