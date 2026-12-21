import { useState, type FormEvent } from 'react'
import { WeightCalendar } from './WeightCalendar.tsx'
import { ChevronDown, X } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldDescription, FieldError } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { todayIso } from '../diary/dates.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { useSubmit } from '../useSubmit.ts'
import { cancelPendingWeight, writeOrQueue } from '../offline/pendingWrites.ts'
import { withPendingWeights } from './pendingWeights.ts'
import { deleteWeight, listWeights } from './weightApi.ts'
import { parseNumber } from '../numbers.ts'
import { WeightDate } from './WeightDate.tsx'
import { WeightStepper } from './WeightStepper.tsx'
import { formatDate, formatKilograms, newestFirst, weightProblem } from './weightRules.ts'

const HISTORY_STEP = 7

export function WeightPage() {
  const [date, setDate] = useState<string>(() => todayIso())
  const [typedText, setTypedText] = useState<string | null>(null)
  const { resource: weights, reload } = useAsyncResource('weights', async (signal) => withPendingWeights(await listWeights(signal)))
  const [historyCount, setHistoryCount] = useState(HISTORY_STEP)
  const save = useSubmit()
  const remove = useSubmit()
  const history = weights.status === 'success' ? weights.data : []
  const existing = history.find((weight) => weight.date === date)
  const startingWeight = existing ?? newestFirst(history)[0]
  const text = typedText ?? (startingWeight ? startingWeight.kilograms.toFixed(2) : '')
  const kilograms = parseNumber(text)
  const problem = weightProblem(kilograms)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (kilograms === null || problem) return
    void save.run(async () => {
      await writeOrQueue({ kind: 'weight', date, kilograms })
      setTypedText(null)
      reload()
    })
  }

  function removeWeight(weightDate: string) {
    void remove.run(async () => {
      cancelPendingWeight(weightDate)
      await deleteWeight(weightDate)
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
          <div id="weight-kilograms-hint" className="text-center">
            {existing && (
              <FieldDescription className="text-center">
                Já existe {formatKilograms(existing.kilograms)} neste dia. Salvar troca o valor.
              </FieldDescription>
            )}
            {problem && <FieldError>{problem}</FieldError>}
          </div>
        </Field>
        <WeightDate date={date} loggedDates={history.map((weight) => weight.date)} onChange={setDate} />
        <Button type="submit" size="lg" disabled={kilograms === null || problem !== null || save.isRunning}>
          {save.isRunning && <Spinner aria-hidden />}
          Salvar peso
        </Button>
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
        <Collapsible className="group/history rounded-lg border" onOpenChange={(open) => open && setHistoryCount(HISTORY_STEP)}>
          <h2>
            <CollapsibleTrigger className="group flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
              <span className="flex-1 font-medium">Histórico</span>
              <span className="text-sm text-muted-foreground">
                {weights.data.length === 1 ? '1 registro' : `${weights.data.length} registros`}
              </span>
              <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
            </CollapsibleTrigger>
          </h2>
          <CollapsibleContent forceMount>
            <div className="invisible grid grid-rows-[0fr] transition-[grid-template-rows,visibility] duration-300 ease-out group-data-[state=open]/history:visible group-data-[state=open]/history:grid-rows-[1fr]">
              <div className="overflow-hidden">
                <ul className="divide-y border-t">
                  {newestFirst(weights.data).slice(0, historyCount).map((weight) => (
                    <li key={weight.date} className="flex items-center gap-3 px-4 py-3">
                      <div className="flex flex-1 flex-col">
                        <span className="font-medium tabular-nums">{formatKilograms(weight.kilograms)}</span>
                        <span className="text-sm text-muted-foreground">
                          {weight.change ? `${formatDate(weight.date)} · ${weight.change}` : formatDate(weight.date)}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Apagar o peso de ${formatDate(weight.date)}`}
                        disabled={remove.isRunning}
                        onClick={() => removeWeight(weight.date)}
                      >
                        <X aria-hidden />
                      </Button>
                    </li>
                  ))}
                </ul>
                {weights.data.length > historyCount && (
                  <Button variant="ghost" className="w-full border-t" onClick={() => setHistoryCount(historyCount + HISTORY_STEP)}>
                    Ver mais
                  </Button>
                )}
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  )
}
