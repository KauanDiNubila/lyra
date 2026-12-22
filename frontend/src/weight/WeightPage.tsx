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
import { cancelPendingWeight, pendingWrites, writeOrQueue } from '../offline/pendingWrites.ts'
import { withPendingWeights } from './pendingWeights.ts'
import { deleteWeight, listWeights, type Weight } from './weightApi.ts'
import { parseNumber } from '../numbers.ts'
import { SaveWeightButton } from './SaveWeightButton.tsx'
import { WeightDate } from './WeightDate.tsx'
import { WeightStepper } from './WeightStepper.tsx'
import { WeightHistory } from './WeightHistory.tsx'
import { formatKilograms, newestFirst, toFieldText, weightProblem } from './weightRules.ts'

const CONFIRMATION_MS = 2000

export function WeightPage() {
  const [date, setDate] = useState<string>(() => todayIso())
  const [typedText, setTypedText] = useState<string | null>(null)
  const [lastSaved, setLastSaved] = useState<Weight | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)
  const { resource: weights, reload } = useAsyncResource('weights', async (signal) => withPendingWeights(await listWeights(signal)))
  const save = useSubmit()
  const remove = useSubmit()
  const history = weights.status === 'success' ? weights.data : []
  const existing = lastSaved?.date === date ? lastSaved : history.find((weight) => weight.date === date)
  const startingWeight = existing ?? newestFirst(history)[0]
  const text = typedText ?? (startingWeight ? toFieldText(startingWeight.kilograms) : '')
  const kilograms = parseNumber(text)
  const problem = weightProblem(kilograms)
  const isUnchanged = existing !== undefined && existing.kilograms === kilograms
  const cannotSave = kilograms === null || problem !== null || isUnchanged
  const isConfirmed = isConfirming && lastSaved?.date === date && typedText === null
  const isWaitingToSend =
    !save.isRunning && pendingWrites().some((write) => write.kind === 'weight' && write.date === date)

  useEffect(() => {
    if (!lastSaved) return
    const timer = setTimeout(() => setIsConfirming(false), CONFIRMATION_MS)
    return () => clearTimeout(timer)
  }, [lastSaved])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (cannotSave) return
    void save.run(async () => {
      await writeOrQueue({ kind: 'weight', date, kilograms })
      setLastSaved({ date, kilograms })
      setIsConfirming(true)
      setTypedText(null)
      reload()
    })
  }

  function removeWeight(weightDate: string) {
    void remove.run(async () => {
      cancelPendingWeight(weightDate)
      await deleteWeight(weightDate)
      setLastSaved((saved) => (saved?.date === weightDate ? null : saved))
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
            {existing && !cannotSave && (
              <FieldDescription className="text-center">
                Vai trocar {formatKilograms(existing.kilograms)} por {formatKilograms(kilograms)}.
              </FieldDescription>
            )}
            {isUnchanged && isWaitingToSend && (
              <FieldDescription className="text-center">
                Salvo no aparelho. Será enviado quando a conexão voltar.
              </FieldDescription>
            )}
            {problem && <FieldError>{problem}</FieldError>}
          </div>
        </Field>
        <WeightDate date={date} loggedDates={history.map((weight) => weight.date)} onChange={setDate} />
        <SaveWeightButton
          replacing={existing !== undefined}
          saving={save.isRunning}
          confirmed={isConfirmed}
          animated={lastSaved !== null}
          disabled={cannotSave}
        />
        <p role="status" className="sr-only">
          {isConfirmed && 'Peso salvo'}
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
