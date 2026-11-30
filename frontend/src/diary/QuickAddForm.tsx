import { useState, type FormEvent } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { useSubmit } from '../useSubmit.ts'
import { quickAddEntry } from './diaryApi.ts'
import { buildQuickEntry, type QuickFields } from './entryChange.ts'

type Props = {
  date: string
  mealName: string
  initialName: string
  onAdded: () => void
}

const NUMBER_FIELDS: { key: Exclude<keyof QuickFields, 'name'>; label: string }[] = [
  { key: 'portions', label: 'Porções' },
  { key: 'kcal', label: 'Calorias (kcal)' },
  { key: 'protein', label: 'Proteína (g)' },
  { key: 'carbohydrate', label: 'Carboidrato (g)' },
  { key: 'fat', label: 'Gordura (g)' },
]

export function QuickAddForm({ date, mealName, initialName, onAdded }: Props) {
  const [fields, setFields] = useState<QuickFields>({
    name: initialName,
    portions: '1',
    kcal: '',
    protein: '',
    carbohydrate: '',
    fat: '',
  })
  const { run, isRunning, error } = useSubmit()
  const entry = buildQuickEntry(fields, mealName)

  function change(key: keyof QuickFields, value: string) {
    setFields((current) => ({ ...current, [key]: value }))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (entry) void run(async () => {
      await quickAddEntry(date, entry)
      onAdded()
    })
  }

  return (
    <form onSubmit={submit} aria-label="Adicionar rápido" className="flex flex-col gap-4">
      {error && <ErrorAlert title="Não foi possível adicionar">{error}</ErrorAlert>}
      <FieldGroup className="grid grid-cols-2 gap-3">
        <Field className="col-span-2">
          <FieldLabel htmlFor="quick-name">Nome</FieldLabel>
          <Input id="quick-name" value={fields.name} onChange={(event) => change('name', event.target.value)} />
          <FieldDescription>Use os valores de uma porção, como na embalagem. O alimento fica salvo para a próxima busca.</FieldDescription>
        </Field>
        {NUMBER_FIELDS.map(({ key, label }) => (
          <Field key={key}>
            <FieldLabel htmlFor={`quick-${key}`}>{label}</FieldLabel>
            <Input
              id={`quick-${key}`}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={fields[key]}
              onChange={(event) => change(key, event.target.value)}
            />
          </Field>
        ))}
      </FieldGroup>
      <Button type="submit" size="lg" disabled={!entry || isRunning}>
        {isRunning && <Spinner aria-hidden />}
        Adicionar ao dia
      </Button>
    </form>
  )
}
