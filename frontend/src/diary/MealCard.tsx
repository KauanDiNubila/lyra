import { ArrowLeftRight, Pencil, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatKcal, formatKcalDifference, formatReference } from '../foods/formatNutrients.ts'
import type { DiaryEntry, Meal } from './diaryApi.ts'
import { differsFromPlan, followsPlan, planNote } from './diaryFormat.ts'

type Props = {
  meal: Meal
  onSelect: (entry: DiaryEntry) => void
  onAdd: () => void
  showsPlanOnlyWhenDifferent?: boolean
}

export function MealCard({ meal, onSelect, onAdd, showsPlanOnlyWhenDifferent = false }: Props) {
  const hasPlan =
    followsPlan(meal.entries) && (!showsPlanOnlyWhenDifferent || differsFromPlan(meal.differenceFromPlan.kcal))

  return (
    <Card className="gap-0 py-0">
      <div className="flex items-baseline justify-between gap-3 px-4 pt-4 pb-1">
        <h2 className="text-base font-semibold tracking-tight">{meal.name}</h2>
        <span className="text-sm font-semibold tabular-nums">{formatKcal(meal.total.kcal)}</span>
      </div>
      {hasPlan && (
        <p className="px-4 text-xs text-muted-foreground">
          Plano {formatKcal(meal.plannedTotal.kcal)} · {formatKcalDifference(meal.differenceFromPlan.kcal)}
        </p>
      )}
      <ul className="mt-2 divide-y border-t">
        {meal.entries.map((entry) => (
          <li key={entry.id}>
            <EntryRow entry={entry} onSelect={() => onSelect(entry)} />
          </li>
        ))}
      </ul>
      <div className="border-t p-1.5">
        <Button
          variant="ghost"
          aria-label={`Adicionar em ${meal.name}`}
          className="h-10 w-full justify-start text-muted-foreground"
          onClick={onAdd}
        >
          <Plus aria-hidden />
          Adicionar
        </Button>
      </div>
    </Card>
  )
}

function EntryRow({ entry, onSelect }: { entry: DiaryEntry; onSelect: () => void }) {
  const isSkipped = entry.origin === 'SKIPPED'
  const note = entry.origin === 'PLANNED' ? null : planNote(entry)

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          data-skipped={isSkipped}
          className="truncate text-sm font-medium data-[skipped=true]:text-muted-foreground data-[skipped=true]:line-through"
        >
          {entry.foodName}
        </span>
        {note && <span className="truncate text-xs text-muted-foreground">{note}</span>}
      </span>
      <OriginMark entry={entry} />
      <span className="flex shrink-0 flex-col items-end gap-0.5 tabular-nums">
        <span className="text-sm">{formatKcal(entry.macros.kcal)}</span>
        <span className="text-xs text-muted-foreground">{formatReference(entry.quantity)}</span>
      </span>
    </button>
  )
}

function OriginMark({ entry }: { entry: DiaryEntry }) {
  if (entry.origin === 'EXTRA') return <Badge variant="outline">Extra</Badge>
  if (entry.origin === 'SWAPPED') return <ArrowLeftRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
  if (entry.origin === 'ADJUSTED') return <Pencil className="size-4 shrink-0 text-muted-foreground" aria-hidden />
  return null
}
