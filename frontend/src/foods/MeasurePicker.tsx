import { useState, type KeyboardEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { parseNumber } from '../numbers.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { useSubmit } from '../useSubmit.ts'
import { addMeasure, fetchMeasures, removeMeasure, type HouseholdMeasure, type Measure, type MeasurementUnit } from './foodApi.ts'
import { unitLabels } from './formatNutrients.ts'
import { measureValue, sameMeasure } from './measures.ts'

const UNIT_VALUE = '__unit'
const NEW_VALUE = '__new'

type Props = {
  foodId: string
  foodName: string
  unit: MeasurementUnit
  value: Measure | null
  onChange: (measure: Measure | null) => void
}

export function MeasurePicker({ foodId, foodName, unit, value, onChange }: Props) {
  const acceptsMeasures = unit !== 'PORTION'
  const { resource, reload } = useAsyncResource(acceptsMeasures ? `measures:${foodId}` : null, (signal) => fetchMeasures(foodId, signal))
  const [isCreating, setIsCreating] = useState(false)
  const { run, isRunning, error } = useSubmit()

  if (!acceptsMeasures) return <span className="text-xs text-muted-foreground">{unitLabels[unit]}</span>

  const loaded = resource.status === 'success' ? resource.data : []
  const options: HouseholdMeasure[] =
    value && !loaded.some((measure) => sameMeasure(measure, value)) ? [...loaded, { ...value, id: value.name, own: false }] : loaded
  const selected = value ? options.find((measure) => sameMeasure(measure, value)) : undefined

  function choose(next: string) {
    if (next === NEW_VALUE) {
      setIsCreating(true)
      return
    }
    const measure = options.find((option) => option.name === next)
    onChange(measure ? measureValue(measure) : null)
  }

  function remove(measure: HouseholdMeasure) {
    void run(async () => {
      await removeMeasure(foodId, measure.id)
      onChange(null)
      reload()
    })
  }

  return (
    <>
      <Select value={selected?.name ?? UNIT_VALUE} onValueChange={choose}>
        <SelectTrigger aria-label={`Medida de ${foodName}`} className="w-32 shrink-0">
          <SelectValue>{selected?.name ?? unitLabels[unit]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={UNIT_VALUE}>{unitLabels[unit]}</SelectItem>
          {options.map((measure) => (
            <SelectItem key={measure.id} value={measure.name}>
              {measure.name} ({measure.amount} {unitLabels[unit]})
            </SelectItem>
          ))}
          <SelectSeparator />
          <SelectItem value={NEW_VALUE}>Nova medida</SelectItem>
        </SelectContent>
      </Select>
      {selected?.own && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Apagar a medida ${selected.name}`}
          disabled={isRunning}
          onClick={() => remove(selected)}
        >
          <Trash2 aria-hidden />
        </Button>
      )}
      {error && !isCreating && (
        <div className="basis-full">
          <ErrorAlert title="Não foi possível apagar">{error}</ErrorAlert>
        </div>
      )}
      {isCreating && (
        <NewMeasureForm
          foodId={foodId}
          foodName={foodName}
          unit={unit}
          onCreated={(measure) => {
            setIsCreating(false)
            onChange(measureValue(measure))
            reload()
          }}
          onCancel={() => setIsCreating(false)}
        />
      )}
    </>
  )
}

type NewMeasureProps = {
  foodId: string
  foodName: string
  unit: MeasurementUnit
  onCreated: (measure: HouseholdMeasure) => void
  onCancel: () => void
}

function NewMeasureForm({ foodId, foodName, unit, onCreated, onCancel }: NewMeasureProps) {
  const [name, setName] = useState('')
  const [pluralName, setPluralName] = useState('')
  const [amountText, setAmountText] = useState('')
  const { run, isRunning, error } = useSubmit()
  const amount = parseNumber(amountText)
  const canCreate = name.trim() !== '' && pluralName.trim() !== '' && amount !== null && amount > 0

  function create() {
    if (!canCreate || amount === null) return
    void run(async () => {
      onCreated(await addMeasure(foodId, { name: name.trim(), pluralName: pluralName.trim(), amount }))
    })
  }

  function createOnEnter(event: KeyboardEvent) {
    if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return
    event.preventDefault()
    create()
  }

  return (
    <section
      aria-label={`Nova medida de ${foodName}`}
      className="flex basis-full flex-col gap-3 rounded-lg border bg-card/60 p-3"
      onKeyDown={createOnEnter}
    >
      {error && <ErrorAlert title="Não foi possível criar">{error}</ErrorAlert>}
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel htmlFor={`measure-name-${foodId}`}>Nome</FieldLabel>
          <Input id={`measure-name-${foodId}`} placeholder="fatia" value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor={`measure-plural-${foodId}`}>Plural</FieldLabel>
          <Input
            id={`measure-plural-${foodId}`}
            placeholder="fatias"
            value={pluralName}
            onChange={(event) => setPluralName(event.target.value)}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor={`measure-amount-${foodId}`}>Quanto vale ({unitLabels[unit]})</FieldLabel>
        <Input
          id={`measure-amount-${foodId}`}
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={amountText}
          onChange={(event) => setAmountText(event.target.value)}
        />
      </Field>
      <div className="flex gap-2">
        <Button type="button" className="flex-1" disabled={!canCreate || isRunning} onClick={create}>
          {isRunning && <Spinner aria-hidden />}
          Criar medida
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </section>
  )
}
