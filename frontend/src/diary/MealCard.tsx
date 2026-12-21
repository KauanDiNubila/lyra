import { ArrowLeftRight, Pencil, Plus, Replace } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { formatKcal, formatKcalDifference, formatMeasureCount, formatReference } from '../foods/formatNutrients.ts'
import type { DiaryEntry, Meal } from './diaryApi.ts'
import { markState, planNote, showsPlanDifference } from './diaryFormat.ts'

type Props = {
  meal: Meal
  onSelect: (entry: DiaryEntry) => void
  onAdd: () => void
  marking: Marking
}

export type Marking = {
  onMeal: (mealName: string, eaten: boolean) => void
  onEntry: (entry: DiaryEntry, eaten: boolean) => void
  isBusy: boolean
}

export function MealCard({ meal, onSelect, onAdd, marking }: Props) {
  const hasPlan = showsPlanDifference(meal.entries, meal.differenceFromPlan.kcal)
  const state = markState(meal.entries)

  return (
    <Card className="gap-0 py-0">
      <div className="flex items-center gap-3 px-4 pt-4 pb-1">
        <h2 className="flex-1 text-base font-semibold tracking-tight">{meal.name}</h2>
        <span className="text-sm font-semibold tabular-nums">{formatKcal(meal.total.kcal)}</span>
        {state === null ? (
          <span className="size-4 shrink-0" />
        ) : (
          <Checkbox
            aria-label={`${meal.name} feita`}
            checked={state}
            disabled={marking.isBusy}
            onCheckedChange={(checked) => marking.onMeal(meal.name, checked === true)}
          />
        )}
      </div>
      {hasPlan && (
        <p className="px-4 text-xs text-muted-foreground">
          Plano {formatKcal(meal.plannedTotal.kcal)} · {formatKcalDifference(meal.differenceFromPlan.kcal)}
        </p>
      )}
      {meal.notes && <p className="px-4 pt-1 text-sm whitespace-pre-line text-muted-foreground">{meal.notes}</p>}
      <ul className="mt-2 divide-y border-t">
        {meal.entries.map((entry) => (
          <li key={entry.id} className="flex items-center transition-colors hover:bg-muted has-focus-visible:bg-muted">
            <EntryRow entry={entry} onSelect={() => onSelect(entry)} />
            <span className="flex shrink-0 pr-4">
              {entry.origin === 'SKIPPED' ? (
                <span className="size-4" />
              ) : (
                <Checkbox
                  className="bg-card"
                  aria-label={`${entry.foodName} comido`}
                  checked={entry.eaten}
                  disabled={marking.isBusy}
                  onCheckedChange={(checked) => marking.onEntry(entry, checked === true)}
                />
              )}
            </span>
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
  const amountLabel = formatReference(entry.quantity)
  const measureCountLabel = entry.measure ? formatMeasureCount(entry.quantity, entry.measure) : null

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex min-h-14 w-full min-w-0 items-center gap-3 py-3 pr-3 pl-4 text-left focus-visible:outline-none"
    >
      <span className="flex min-w-28 flex-1 flex-col gap-0.5">
        <span
          data-skipped={isSkipped}
          className="truncate text-sm font-medium data-[skipped=true]:text-muted-foreground data-[skipped=true]:line-through"
        >
          {entry.foodName}
        </span>
        <EntryDetail entry={entry} />
      </span>
      <OriginMark entry={entry} />
      <span className="flex min-w-0 flex-col items-end gap-0.5 text-right tabular-nums">
        <span className="text-base font-semibold">{measureCountLabel ?? amountLabel}</span>
        <span className="text-xs text-muted-foreground">
          {measureCountLabel && `${amountLabel} · `}
          {formatKcal(entry.macros.kcal)}
        </span>
      </span>
    </button>
  )
}

function EntryDetail({ entry }: { entry: DiaryEntry }) {
  if (entry.origin !== 'PLANNED') {
    const note = planNote(entry)
    return note && <span className="truncate text-xs text-muted-foreground">{note}</span>
  }
  const optionCount = entry.alternatives.length
  if (optionCount === 0) return null
  return (
    <Badge variant="secondary" className="mt-0.5 text-muted-foreground">
      <Replace aria-hidden />
      {optionCount === 1 ? '1 substituição' : `${optionCount} substituições`}
    </Badge>
  )
}

function OriginMark({ entry }: { entry: DiaryEntry }) {
  if (entry.origin === 'EXTRA') return <Badge variant="outline">Extra</Badge>
  if (entry.origin === 'SWAPPED') return <ArrowLeftRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
  if (entry.origin === 'ADJUSTED') return <Pencil className="size-4 shrink-0 text-muted-foreground" aria-hidden />
  return null
}
