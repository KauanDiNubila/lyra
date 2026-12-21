import { formatDecimal, type MacroValues } from '../foods/formatNutrients.ts'

const MACROS: { key: 'protein' | 'carbohydrate' | 'fat'; label: string; name: string }[] = [
  { key: 'protein', label: 'P', name: 'Proteína' },
  { key: 'carbohydrate', label: 'C', name: 'Carboidrato' },
  { key: 'fat', label: 'G', name: 'Gordura' },
]

type Props = {
  totals: MacroValues | null
  targets: Record<keyof MacroValues, number | null>
  problems: string[]
}

export function PlanSummaryBar({ totals, targets, problems }: Props) {
  return (
    <div className="flex flex-col gap-0.5 px-4 py-2 text-center">
      {totals && (
        <div role="status" aria-label="Soma do dia" className="tabular-nums">
          <p className="text-sm font-semibold">{against(totals.kcal, targets.kcal)} kcal</p>
          <p className="text-xs text-muted-foreground">
            {MACROS.map(({ key, label, name }) => (
              <span key={key} className="mx-1.5 whitespace-nowrap">
                <abbr title={name} className="no-underline">{label}</abbr> {against(totals[key], targets[key])} g
              </span>
            ))}
          </p>
        </div>
      )}
      {problems.length > 0 && (
        <p className="text-xs text-destructive">
          {problems[0]}
          {problems.length > 1 && ` (e mais ${problems.length - 1})`}
        </p>
      )}
    </div>
  )
}

function against(total: number, target: number | null): string {
  return target === null ? formatDecimal(total) : `${formatDecimal(total)} de ${formatDecimal(target)}`
}
