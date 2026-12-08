import { formatKcal, formatKcalDifference } from '../foods/formatNutrients.ts'
import type { DiaryDay } from './diaryApi.ts'
import { showsPlanDifference } from './diaryFormat.ts'
import { MacroCard } from './MacroCard.tsx'

export function DaySummary({ day }: { day: DiaryDay }) {
  const hasPlan = showsPlanDifference(day.meals.flatMap((meal) => meal.entries), day.differenceFromPlan.kcal)

  return (
    <MacroCard title="Consumido" eaten={day.eatenTotal} target={day.targets} targetWord="meta" barSuffix="da meta">
      {hasPlan && (
        <p className="text-sm text-muted-foreground">
          Plano {formatKcal(day.plannedTotal.kcal)} · {formatKcalDifference(day.differenceFromPlan.kcal)}
        </p>
      )}
    </MacroCard>
  )
}
