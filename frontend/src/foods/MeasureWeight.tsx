import type { Measure, MeasurementUnit } from './foodApi.ts'
import { formatReference } from './formatNutrients.ts'

type Props = {
  amount: number | null
  unit: MeasurementUnit
  measure: Measure | null
}

export function MeasureWeight({ amount, unit, measure }: Props) {
  if (!measure || amount === null) return null
  return <p className="basis-full text-xs text-muted-foreground">= {formatReference({ amount, unit })}</p>
}
