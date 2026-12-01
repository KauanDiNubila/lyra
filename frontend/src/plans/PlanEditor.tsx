import { useEffect, useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { useIsDesktop } from '../useIsDesktop.ts'
import { parseNumber } from '../numbers.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { useSubmit } from '../useSubmit.ts'
import { MealEditor } from './MealEditor.tsx'
import { createPlan, fetchPlan, replacePlan } from './planApi.ts'
import { emptyForm, emptyMeal, formFromPlan, toRequest, type MealDraft, type PlanFormState, type PlanTarget } from './planDraft.ts'

type Props = {
  target: PlanTarget
  isOpen: boolean
  onClose: () => void
  onSaved: () => void
}

const TARGET_FIELDS: { key: 'kcal' | 'protein' | 'carbohydrate' | 'fat'; label: string }[] = [
  { key: 'kcal', label: 'Calorias (kcal)' },
  { key: 'protein', label: 'Proteína (g)' },
  { key: 'carbohydrate', label: 'Carboidrato (g)' },
  { key: 'fat', label: 'Gordura (g)' },
]

export function PlanEditor({ target, isOpen, onClose, onSaved }: Props) {
  const [isDirty, setIsDirty] = useState(false)
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false)

  const isDesktop = useIsDesktop()

  function requestClose() {
    if (isDirty) setIsConfirmingDiscard(true)
    else onClose()
  }

  function discard() {
    setIsConfirmingDiscard(false)
    onClose()
  }

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && requestClose()}>
      <SheetContent
        side={isDesktop ? 'right' : 'bottom'}
        showCloseButton={false}
        className="gap-0 overflow-y-auto border-0 bg-background p-0 data-[side=bottom]:h-dvh data-[side=right]:w-full data-[side=right]:border-l data-[side=right]:sm:max-w-2xl"
      >
        <SheetHeader className="glass sticky top-0 z-10 flex-row items-start justify-between gap-3 border-x-0 border-t-0">
          <div className="flex flex-col gap-0.5">
            <SheetTitle className="text-lg">{target.kind === 'new' ? 'Novo plano' : 'Editar plano'}</SheetTitle>
            <SheetDescription>As metas do dia e o que comer em cada refeição.</SheetDescription>
          </div>
          <Button variant="ghost" size="icon-lg" aria-label="Fechar" onClick={requestClose}>
            <X aria-hidden />
          </Button>
        </SheetHeader>
        {target.kind === 'new' ? (
          <PlanForm initial={emptyForm()} planId={null} onDirtyChange={setIsDirty} onSaved={onSaved} />
        ) : (
          <ExistingPlan key={target.planId} planId={target.planId} onDirtyChange={setIsDirty} onSaved={onSaved} />
        )}
        <AlertDialog open={isConfirmingDiscard} onOpenChange={setIsConfirmingDiscard}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Descartar as alterações?</AlertDialogTitle>
              <AlertDialogDescription>O que você mudou neste plano ainda não foi salvo e vai se perder.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Continuar editando</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={discard}>
                Descartar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  )
}

type FormHandlers = {
  onDirtyChange: (isDirty: boolean) => void
  onSaved: () => void
}

function ExistingPlan({ planId, onDirtyChange, onSaved }: FormHandlers & { planId: string }) {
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
  return <PlanForm initial={formFromPlan(plan.data)} planId={planId} onDirtyChange={onDirtyChange} onSaved={onSaved} />
}

function PlanForm({ initial, planId, onDirtyChange, onSaved }: FormHandlers & { initial: PlanFormState; planId: string | null }) {
  const [start] = useState(initial)
  const [form, setForm] = useState(initial)
  const { run, isRunning, error } = useSubmit()
  const request = toRequest(form)
  const isDirty = JSON.stringify(form) !== JSON.stringify(start)

  useEffect(() => {
    onDirtyChange(isDirty)
    return () => onDirtyChange(false)
  }, [isDirty, onDirtyChange])

  function updateMeal(key: number, update: (meal: MealDraft) => MealDraft) {
    setForm((current) => ({ ...current, meals: current.meals.map((meal) => (meal.key === key ? update(meal) : meal)) }))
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
        <Input
          id="plan-name"
          value={form.name}
          onChange={(event) => {
            const name = event.target.value
            setForm((current) => ({ ...current, name }))
          }}
        />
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
                onChange={(event) => {
                  const value = parseNumber(event.target.value)
                  setForm((current) => ({ ...current, [key]: value }))
                }}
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
            onChange={(update) => updateMeal(meal.key, update)}
            onRemove={() => removeMeal(meal.key)}
          />
        ))}
        <Button type="button" variant="outline" onClick={() => setForm((current) => ({ ...current, meals: [...current.meals, emptyMeal()] }))}>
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
          Para salvar: dê um nome, preencha as quatro metas, e cada refeição precisa de um nome diferente das outras e de pelo menos um
          alimento com quantidade.
        </p>
      )}
    </form>
  )
}
