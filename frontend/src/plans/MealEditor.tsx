import { useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { Food } from '../foods/foodApi.ts'
import { FoodPicker } from '../foods/FoodPicker.tsx'
import { unitLabels } from '../foods/formatNutrients.ts'
import { parseNumber } from '../numbers.ts'
import { newKey, type ISOTimeString, type ItemDraft, type MealDraft } from './planDraft.ts'

type Props = {
  meal: MealDraft
  position: number
  canRemove: boolean
  onChange: (update: (meal: MealDraft) => MealDraft) => void
  onRemove: () => void
}

export function MealEditor({ meal, position, canRemove, onChange, onRemove }: Props) {
  const [isPicking, setIsPicking] = useState(false)

  function addFood(food: Food) {
    const item: ItemDraft = {
      key: newKey(),
      foodId: food.id,
      foodName: food.name,
      unit: food.referenceAmount.unit,
      amount: food.referenceAmount.amount,
    }
    onChange((current) => ({ ...current, items: [...current.items, item] }))
    setIsPicking(false)
  }

  function updateItem(key: number, amount: number | null) {
    onChange((current) => ({ ...current, items: current.items.map((item) => (item.key === key ? { ...item, amount } : item)) }))
  }

  function removeItem(key: number) {
    onChange((current) => ({ ...current, items: current.items.filter((item) => item.key !== key) }))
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
          <Input
            id={`meal-time-${meal.key}`}
            type="time"
            value={meal.time?.slice(0, 5) ?? ''}
            onChange={(event) => {
              const time = (event.target.value || null) as ISOTimeString | null
              onChange((current) => ({ ...current, time }))
            }}
          />
        </Field>
      </div>
      {meal.items.length > 0 && (
        <ul className="flex flex-col divide-y rounded-lg border">
          {meal.items.map((item) => (
            <li key={item.key} className="flex items-center gap-2 py-1.5 pr-1 pl-3">
              <span className="min-w-0 flex-1 truncate text-sm">{item.foodName}</span>
              <Input
                aria-label={`Quantidade de ${item.foodName} (${unitLabels[item.unit]})`}
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                className="w-20"
                value={item.amount ?? ''}
                onChange={(event) => updateItem(item.key, parseNumber(event.target.value))}
              />
              <span className="w-10 text-xs text-muted-foreground">{unitLabels[item.unit]}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                aria-label={`Remover ${item.foodName}`}
                onClick={() => removeItem(item.key)}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {isPicking ? (
        <FoodPicker
          onSelect={addFood}
          whenEmpty={<p className="text-sm text-muted-foreground">Nenhum alimento encontrado.</p>}
          backLabel="Cancelar"
          onBack={() => setIsPicking(false)}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setIsPicking(true)}>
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
