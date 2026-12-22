import { useEffect, useState, type FormEvent } from 'react'
import { WeightCalendar } from './WeightCalendar.tsx'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldDescription, FieldError } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { todayIso } from '../diary/dates.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { useSubmit } from '../useSubmit.ts'
import { writeOrQueue } from '../offline/pendingWrites.ts'
import { deleteWeightAndPending, pendingWeightOn, withPendingWeights, withWeight } from './pendingWeights.ts'
import { listWeights, type Weight } from './weightApi.ts'
import { parseNumber } from '../numbers.ts'
import { SaveWeightButton } from './SaveWeightButton.tsx'
import { WeightDate } from './WeightDate.tsx'
import { WeightStepper } from './WeightStepper.tsx'
import { WeightHistory } from './WeightHistory.tsx'
import { formatKilograms, newestFirst, toFieldText, weightFormState, weightProblem } from './weightRules.ts'

const CONFIRMATION_MS = 2000

export function WeightPage() {
  const [date, setDate] = useState<string>(() => todayIso())
  const [typedText, setTypedText] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<Weight | null>(null)
  const { resource: weights, reload, update } = useAsyncResource('weights', async (signal) => withPendingWeights(await listWeights(signal)))
  const save = useSubmit()
  const remove = useSubmit()
  const history = weights.status === 'success' ? weights.data : []
  const queued = save.isRunning ? undefined : pendingWeightOn(date)
  const existing = queued ?? history.find((weight) => weight.date === date)
  const startingWeight = existing ?? newestFirst(history)[0]
  const text = typedText ?? (startingWeight ? toFieldText(startingWeight.kilograms) : '')
  const kilograms = parseNumber(text)
  const problem = weightProblem(kilograms)
  const state = weightFormState({
    kilograms,
    existing,
    isQueued: queued !== undefined,
    isConfirmed: confirmation?.date === date && confirmation.kilograms === kilograms,
  })
  const cannotSave = kilograms === null || problem !== null || state === 'unchanged' || state === 'confirmed'

  useEffect(() => {
    if (!confirmation) return
    const timer = setTimeout(() => setConfirmation(null), CONFIRMATION_MS)
    return () => clearTimeout(timer)
  }, [confirmation])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (cannotSave) return
    void save.run(async () => {
      await writeOrQueue({ kind: 'weight', date, kilograms })
      update((current) => withWeight(current, { date, kilograms }))
      if (weights.status === 'success') setTypedText((current) => (current === typedText ? null : current))
      if (pendingWeightOn(date)) return
      setConfirmation({ date, kilograms })
      reload()
    })
  }

  function removeWeight(weightDate: string) {
    void remove.run(async () => {
      await deleteWeightAndPending(weightDate)
      setConfirmation(null)
      reload()
    })
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Peso</h1>
      {weights.status === 'success' && weights.data.length > 0 && <WeightCalendar weights={weights.data} />}
      <form onSubmit={submit} aria-label="Registrar peso" className="flex flex-col gap-4">
        {save.error && (
          <ErrorAlert title="Não foi possível salvar o peso">{save.error}</ErrorAlert>
        )}
        <Field data-invalid={problem !== null}>
          <WeightStepper text={text} invalid={problem !== null} describedBy="weight-kilograms-hint" onChange={setTypedText} />
          <div id="weight-kilograms-hint" className="min-h-5.25 text-center">
            {state === 'replacing' && existing && !cannotSave && (
              <FieldDescription className="text-center">
                Vai trocar {formatKilograms(existing.kilograms)} por {formatKilograms(kilograms)}.
              </FieldDescription>
            )}
            {state === 'queued' && (
              <FieldDescription className="text-center">
                Salvo só neste aparelho. Ainda não foi enviado.
              </FieldDescription>
            )}
            {problem && <FieldError>{problem}</FieldError>}
          </div>
        </Field>
        <WeightDate date={date} loggedDates={history.map((weight) => weight.date)} onChange={setDate} />
        <SaveWeightButton
          state={state}
          saving={save.isRunning}
          disabled={cannotSave}
        />
        <p role="status" className="sr-only">
          {state === 'confirmed' && 'Peso salvo'}
          {state === 'queued' && 'Peso guardado só neste aparelho'}
        </p>
      </form>
      {remove.error && (
        <ErrorAlert title="Não foi possível apagar o peso">{remove.error}</ErrorAlert>
      )}
      {weights.status === 'loading' && (
        <Spinner className="mx-auto size-6 text-muted-foreground" aria-label="Carregando os pesos" />
      )}
      {weights.status === 'error' && (
        <div className="flex flex-col gap-3">
          <ErrorAlert title="Não foi possível carregar os pesos">{weights.message}</ErrorAlert>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}
      {weights.status === 'success' && weights.data.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Nenhum peso registrado</EmptyTitle>
            <EmptyDescription>Registre o peso de hoje para começar a acompanhar.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {weights.status === 'success' && weights.data.length > 0 && (
        <WeightHistory weights={weights.data} removing={remove.isRunning} onRemove={removeWeight} />
      )}
    </div>
  )
}
