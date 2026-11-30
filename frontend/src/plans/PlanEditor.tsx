import { useState, type FormEvent } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { parseNumber } from '../numbers.ts'
import type { Food } from '../foods/foodApi.ts'
import { FoodSearch } from '../foods/FoodSearch.tsx'
import { unitLabels } from '../foods/formatNutrients.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { useSubmit } from '../useSubmit.ts'
import { createPlan, fetchPlan, replacePlan } from './planApi.ts'
import {
  emptyForm,
  emptyMeal,
  formFromPlan,
  newKey,
  toRequest,
  type ISOTimeString,
  type ItemDraft,
  type MealDraft,
  type PlanFormState,
} from './planDraft.ts'

type Props = {
  planId: string | null
  onClose: () => void
  onSaved: () => void
}

const TARGET_FIELDS: { key: 'kcal' | 'protein' | 'carbohydrate' | 'fat'; label: string }[] = [
  { key: 'kcal', label: 'Calorias (kcal)' },
  { key: 'protein', label: 'Proteína (g)' },
  { key: 'carbohydrate', label: 'Carboidrato (g)' },
  { key: 'fat', label: 'Gordura (g)' },
]

export function PlanEditor({ planId, onClose, onSaved }: Props) {
  const isNew = planId === 'new'

  return (
    <Sheet open={planId !== null} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent side="bottom" showCloseButton={false} className="gap-0 overflow-y-auto data-[side=bottom]:h-dvh border-0 bg-background p-0">
        <SheetHeader className="glass sticky top-0 z-10 flex-row items-start justify-between gap-3 border-x-0 border-t-0">
          <div className="flex flex-col gap-0.5">
            <SheetTitle className="text-lg">{isNew ? 'Novo plano' : 'Editar plano'}</SheetTitle>
            <SheetDescription>As metas do dia e o que comer em cada refeição.</SheetDescription>
          </div>
          <SheetClose asChild>
            <Button variant="ghost" size="icon-lg" aria-label="Fechar">
              <X aria-hidden />
            </Button>
          </SheetClose>
        </SheetHeader>
        {isNew && <PlanForm initial={emptyForm()} planId={null} onSaved={onSaved} />}
        {planId !== null && !isNew && <ExistingPlan planId={planId} onSaved={onSaved} />}
      </SheetContent>
    </Sheet>
  )
}

function ExistingPlan({ planId, onSaved }: { planId: string; onSaved: () => void }) {
  const { resource: plan, reload } = useAsyncResource(`plan:${planId}`, (signal) => fetchPlan(planId, signal))

  if (plan.status === 'error') {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-4">
        <ErrorAlert title="Não foi possível abrir o plano">{plan.message}</ErrorAlert>
        <Button variant="outline" onClick={reload}>
          Tentar de novo
        </Button>
      </div>
    )
  }
  if (plan.status !== 'success') return <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando o plano" />
  return <PlanForm initial={formFromPlan(plan.data)} planId={planId} onSaved={onSaved} />
}

type PlanFormProps = {
  initial: PlanFormState
  planId: string | null
  onSaved: () => void
}

function PlanForm({ initial, planId, onSaved }: PlanFormProps) {
  const [form, setForm] = useState(initial)
  const { run, isRunning, error } = useSubmit()
  const request = toRequest(form)

  function updateMeal(key: number, change: Partial<MealDraft>) {
    setForm((current) => ({ ...current, meals: current.meals.map((meal) => (meal.key === key ? { ...meal, ...change } : meal)) }))
  }

  function removeMeal(key: number) {
    setForm((current) => ({ ...current, meals: current.meals.filter((meal) => meal.key !== key) }))
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (request) void run(async () => {
      await (planId === null ? createPlan(request) : replacePlan(planId, request))
      onSaved()
    })
  }

  return (
    <form onSubmit={save} aria-label="Plano" className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {error && <ErrorAlert title="Não foi possível salvar o plano">{error}</ErrorAlert>}
      <Field>
        <FieldLabel htmlFor="plan-name">Nome do plano</FieldLabel>
        <Input id="plan-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      </Field>
      <section className="flex flex-col gap-3">
        <h3 className="font-semibold">Metas do dia</h3>
        <FieldGroup className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TARGET_FIELDS.map(({ key, label }) => (
            <Field key={key}>
              <FieldLabel htmlFor={`target-${key}`}>{label}</FieldLabel>
              <Input
                id={`target-${key}`}
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={form[key] ?? ''}
                onChange={(event) => setForm({ ...form, [key]: parseNumber(event.target.value) })}
              />
            </Field>
          ))}
        </FieldGroup>
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="font-semibold">Refeições</h3>
        {form.meals.map((meal, index) => (
          <MealEditor
            key={meal.key}
            meal={meal}
            position={index + 1}
            canRemove={form.meals.length > 1}
            onChange={(change) => updateMeal(meal.key, change)}
            onRemove={() => removeMeal(meal.key)}
          />
        ))}
        <Button type="button" variant="outline" onClick={() => setForm({ ...form, meals: [...form.meals, emptyMeal()] })}>
          <Plus aria-hidden />
          Adicionar refeição
        </Button>
      </section>
      <Button type="submit" size="lg" disabled={!request || isRunning}>
        {isRunning && <Spinner aria-hidden />}
        Salvar plano
      </Button>
      {!request && (
        <p className="text-center text-sm text-muted-foreground">
          Para salvar: dê um nome, preencha as quatro metas, e cada refeição precisa de um nome e de pelo menos um alimento com quantidade.
        </p>
      )}
    </form>
  )
}

type MealEditorProps = {
  meal: MealDraft
  position: number
  canRemove: boolean
  onChange: (change: Partial<MealDraft>) => void
  onRemove: () => void
}

function MealEditor({ meal, position, canRemove, onChange, onRemove }: MealEditorProps) {
  const [isPicking, setIsPicking] = useState(false)
  const [query, setQuery] = useState('')

  function addFood(food: Food) {
    const item: ItemDraft = {
      key: newKey(),
      foodId: food.id,
      foodName: food.name,
      unit: food.referenceAmount.unit,
      amount: food.referenceAmount.amount,
    }
    onChange({ items: [...meal.items, item] })
    setIsPicking(false)
    setQuery('')
  }

  function updateItem(key: number, amount: number | null) {
    onChange({ items: meal.items.map((item) => (item.key === key ? { ...item, amount } : item)) })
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
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`meal-time-${meal.key}`}>Horário</FieldLabel>
          <Input
            id={`meal-time-${meal.key}`}
            type="time"
            value={meal.time?.slice(0, 5) ?? ''}
            onChange={(event) => onChange({ time: (event.target.value || null) as ISOTimeString | null })}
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
                onClick={() => onChange({ items: meal.items.filter((other) => other.key !== item.key) })}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {isPicking ? (
        <div className="flex flex-col gap-2">
          <FoodSearch
            query={query}
            onQueryChange={setQuery}
            onSelect={addFood}
            whenEmpty={<p className="text-sm text-muted-foreground">Nenhum alimento encontrado.</p>}
          />
          <Button type="button" variant="ghost" onClick={() => setIsPicking(false)}>
            Cancelar
          </Button>
        </div>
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
