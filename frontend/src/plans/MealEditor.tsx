import { useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { Food } from '../foods/foodApi.ts'
import { FoodPicker } from '../foods/FoodPicker.tsx'
import { MeasurePicker } from '../foods/MeasurePicker.tsx'
import { defaultQuantity } from '../foods/measures.ts'
import { MeasureWeight } from '../foods/MeasureWeight.tsx'
import { useMeasuredAmount } from '../foods/useMeasuredAmount.ts'
import { unitLabels } from '../foods/formatNutrients.ts'
import { newKey, type AlternativeDraft, type ItemDraft, type MealDraft } from './planDraft.ts'
import { TimeSelect } from './TimeSelect.tsx'

type Props = {
  meal: MealDraft
  position: number
  canRemove: boolean
  onChange: (update: (meal: MealDraft) => MealDraft) => void
  onRemove: () => void
}

function draftOf(food: Food): AlternativeDraft {
  return {
    key: newKey(),
    foodId: food.id,
    foodName: food.name,
    unit: food.referenceAmount.unit,
    ...defaultQuantity(food),
  }
}

export function MealEditor({ meal, position, canRemove, onChange, onRemove }: Props) {
  const [pickingFor, setPickingFor] = useState<'item' | ItemDraft | null>(null)

  function addFood(food: Food) {
    if (pickingFor === 'item') {
      const item: ItemDraft = { ...draftOf(food), alternatives: [] }
      onChange((current) => ({ ...current, items: [...current.items, item] }))
    } else if (pickingFor) {
      const itemKey = pickingFor.key
      updateItem(itemKey, (item) => ({ ...item, alternatives: [...item.alternatives, draftOf(food)] }))
    }
    setPickingFor(null)
  }

  function updateItem(key: number, update: (item: ItemDraft) => ItemDraft) {
    onChange((current) => ({ ...current, items: current.items.map((item) => (item.key === key ? update(item) : item)) }))
  }

  function removeItem(key: number) {
    onChange((current) => ({ ...current, items: current.items.filter((item) => item.key !== key) }))
  }

  function updateAlternative(itemKey: number, key: number, change: Partial<AlternativeDraft>) {
    updateItem(itemKey, (item) => ({
      ...item,
      alternatives: item.alternatives.map((alternative) => (alternative.key === key ? { ...alternative, ...change } : alternative)),
    }))
  }

  function removeAlternative(itemKey: number, key: number) {
    updateItem(itemKey, (item) => ({ ...item, alternatives: item.alternatives.filter((alternative) => alternative.key !== key) }))
  }

  return (
    <Card className="gap-3 px-4">
      <div className="grid grid-cols-[1fr_auto] items-end gap-3">
        <Field>
          <FieldLabel htmlFor={`meal-name-${meal.key}`}>Refeição {position}</FieldLabel>
          <Input
            id={`meal-name-${meal.key}`}
            placeholder="Ex.: Café da manhã"
            value={meal.name}
            onChange={(event) => {
              const name = event.target.value
              onChange((current) => ({ ...current, name }))
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`meal-time-${meal.key}`}>Horário</FieldLabel>
          <TimeSelect id={`meal-time-${meal.key}`} value={meal.time} onChange={(time) => onChange((current) => ({ ...current, time }))} />
        </Field>
      </div>
      {meal.items.length > 0 && (
        <ul className="flex flex-col divide-y rounded-lg border">
          {meal.items.map((item) => (
            <li key={item.key} className="flex flex-col py-1.5 pr-1 pl-3">
              <AmountRow
                draft={item}
                onChange={(change) => updateItem(item.key, (current) => ({ ...current, ...change }))}
                onRemove={() => removeItem(item.key)}
              />
              {item.alternatives.length > 0 && (
                <ul aria-label={`Substituições de ${item.foodName}`} className="flex flex-col border-l pl-3">
                  {item.alternatives.map((alternative) => (
                    <li key={alternative.key}>
                      <AmountRow
                        draft={alternative}
                        prefix="ou"
                        onChange={(change) => updateAlternative(item.key, alternative.key, change)}
                        onRemove={() => removeAlternative(item.key, alternative.key)}
                      />
                    </li>
                  ))}
                </ul>
              )}
              <Button
                type="button"
                variant="ghost"
                className="self-start text-muted-foreground"
                aria-label={`Adicionar substituição de ${item.foodName}`}
                onClick={() => setPickingFor(item)}
              >
                <Plus aria-hidden />
                Substituição
              </Button>
            </li>
          ))}
        </ul>
      )}
      {pickingFor ? (
        <div className="flex flex-col gap-2">
          {pickingFor !== 'item' && (
            <p className="text-sm text-muted-foreground">Substituição de {pickingFor.foodName}</p>
          )}
          <FoodPicker
            onSelect={addFood}
            whenEmpty={<p className="text-sm text-muted-foreground">Nenhum alimento encontrado.</p>}
            backLabel="Cancelar"
            onBack={() => setPickingFor(null)}
          />
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setPickingFor('item')}>
            <Plus aria-hidden />
            Adicionar alimento
          </Button>
          {canRemove && (
            <Button type="button" variant="ghost" className="ml-auto text-destructive" onClick={onRemove}>
              <Trash2 aria-hidden />
              Remover refeição
            </Button>
          )}
        </div>
      )}
    </Card>
  )
}

type AmountRowProps = {
  draft: AlternativeDraft
  prefix?: string
  onChange: (change: Partial<AlternativeDraft>) => void
  onRemove: () => void
}

function AmountRow({ draft, prefix, onChange, onRemove }: AmountRowProps) {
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
