import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Plus } from 'lucide-react'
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
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { usePanelSide } from '../useIsDesktop.ts'
import { parseNumber } from '../numbers.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { useSubmit } from '../useSubmit.ts'
import { MealEditor } from './MealEditor.tsx'
import { createPlan, fetchPlan, replacePlan } from './planApi.ts'
import {
  copyOfPlan,
  duplicateMeal,
  emptyForm,
  emptyMeal,
  formFromPlan,
  moveMeal,
  problemsOf,
  toRequest,
  type MealDraft,
  type PlanFormState,
  type PlanTarget,
} from './planDraft.ts'
import { PlanSummaryBar } from './PlanSummaryBar.tsx'
import { dayTotals } from './planTotals.ts'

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

const PERIOD_FIELDS: { key: 'startsOn' | 'endsOn'; label: string }[] = [
  { key: 'startsOn', label: 'Início' },
  { key: 'endsOn', label: 'Fim (opcional)' },
]

export function PlanEditor({ target, isOpen, onClose, onSaved }: Props) {
  const [isDirty, setIsDirty] = useState(false)
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false)

  const side = usePanelSide()
  const title = target.kind === 'existing' ? 'Editar plano' : 'Novo plano'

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
        side={side}
        showCloseButton={false}
        className="gap-0 overflow-y-auto border-0 bg-background p-0 data-[side=bottom]:h-[var(--visual-height,100dvh)] data-[side=bottom]:max-h-none data-[side=right]:w-full data-[side=right]:border-l data-[side=right]:sm:max-w-2xl"
      >
        {target.kind === 'new' ? (
          <PlanForm initial={emptyForm()} planId={null} title={title} onCancel={requestClose} onDirtyChange={setIsDirty} onSaved={onSaved} />
        ) : (
          <ExistingPlan
            key={`${target.kind}:${target.planId}`}
            planId={target.planId}
            isCopy={target.kind === 'copy'}
            title={title}
            onCancel={requestClose}
            onDirtyChange={setIsDirty}
            onSaved={onSaved}
          />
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
  title: string
  onCancel: () => void
  onDirtyChange: (isDirty: boolean) => void
  onSaved: () => void
}

type HeaderProps = { title: string; onCancel: () => void; saveButton?: ReactNode; children?: ReactNode }

function EditorHeader({ title, onCancel, saveButton, children }: HeaderProps) {
  return (
    <div className="glass sticky top-0 z-10 border-x-0 border-t-0">
    <SheetHeader className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 py-2">
      <Button type="button" variant="ghost" className="justify-self-start" onClick={onCancel}>
        Cancelar
      </Button>
      <SheetTitle className="truncate text-base font-semibold">{title}</SheetTitle>
      <SheetDescription className="sr-only">As metas do dia e o que comer em cada refeição.</SheetDescription>
      <div className="justify-self-end">{saveButton}</div>
    </SheetHeader>
      {children}
    </div>
  )
}

function ExistingPlan({ planId, isCopy, title, onCancel, onDirtyChange, onSaved }: FormHandlers & { planId: string; isCopy: boolean }) {
  const { resource: plan, reload } = useAsyncResource(`plan:${planId}`, (signal) => fetchPlan(planId, signal))

  if (plan.status === 'success') {
    return (
      <PlanForm
        initial={isCopy ? copyOfPlan(plan.data) : formFromPlan(plan.data)}
        planId={isCopy ? null : planId}
        title={title}
        onCancel={onCancel}
        onDirtyChange={onDirtyChange}
        onSaved={onSaved}
      />
    )
  }
  return (
    <>
      <EditorHeader title={title} onCancel={onCancel} />
      {plan.status === 'error' ? (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-4">
          <ErrorAlert title="Não foi possível abrir o plano">{plan.message}</ErrorAlert>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      ) : (
        <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando o plano" />
      )}
    </>
  )
}

function PlanForm({ initial, planId, title, onCancel, onDirtyChange, onSaved }: FormHandlers & { initial: PlanFormState; planId: string | null }) {
  const [start] = useState(initial)
  const [form, setForm] = useState(initial)
  const { run, isRunning, error } = useSubmit()
  const problems = problemsOf(form)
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
    const request = toRequest(form)
    if (request) void run(async () => {
      await (planId === null ? createPlan(request) : replacePlan(planId, request))
      onSaved()
    })
  }

  return (
    <form onSubmit={save} aria-label="Plano">
      <EditorHeader
        title={title}
        onCancel={onCancel}
        saveButton={
          <Button type="submit" aria-label="Salvar plano" disabled={problems.length > 0 || isRunning}>
            {isRunning && <Spinner aria-hidden />}
            Salvar
          </Button>
        }
      >
        <PlanSummaryBar totals={dayTotals(form.meals)} targets={form} problems={problems} />
      </EditorHeader>
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-4 pb-(--sheet-bottom-space)">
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
          <h3 className="font-semibold">Período</h3>
          <FieldGroup className="grid grid-cols-2 gap-3">
            {PERIOD_FIELDS.map(({ key, label }) => (
              <Field key={key}>
                <FieldLabel htmlFor={`plan-${key}`}>{label}</FieldLabel>
                <Input
                  id={`plan-${key}`}
                  type="date"
                  value={form[key]}
                  onChange={(event) => {
                    const value = event.target.value
                    setForm((current) => ({ ...current, [key]: value }))
                  }}
                />
              </Field>
            ))}
          </FieldGroup>
          <FieldDescription>Com o plano ativo, os dias passados dentro do período abrem preenchidos, ainda sem marcar como comido.</FieldDescription>
        </section>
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
              count={form.meals.length}
              onChange={(update) => updateMeal(meal.key, update)}
              onRemove={() => removeMeal(meal.key)}
              onDuplicate={() => setForm((current) => ({ ...current, meals: duplicateMeal(current.meals, meal.key) }))}
              onMove={(step) => setForm((current) => ({ ...current, meals: moveMeal(current.meals, meal.key, step) }))}
            />
          ))}
          <Button type="button" variant="outline" onClick={() => setForm((current) => ({ ...current, meals: [...current.meals, emptyMeal()] }))}>
            <Plus aria-hidden />
            Adicionar refeição
          </Button>
        </section>
      </div>
    </form>
  )
}
