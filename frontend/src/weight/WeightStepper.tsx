import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { parseNumber } from '../numbers.ts'
import { MAX_KILOGRAMS, MIN_KILOGRAMS, roundToHundredth, toFieldText } from './weightRules.ts'

const FIRST_KILOGRAMS = 70
const STEP_KILOGRAMS = 0.05

type Props = {
  text: string
  invalid: boolean
  describedBy: string
  onChange: (text: string) => void
}

export function WeightStepper({ text, invalid, describedBy, onChange }: Props) {
  const current = parseNumber(text)
  const isUnreadable = text.trim() !== '' && current === null

  function shift(direction: 1 | -1) {
    const next = roundToHundredth((current ?? FIRST_KILOGRAMS) + direction * STEP_KILOGRAMS)
    onChange(toFieldText(Math.min(MAX_KILOGRAMS, Math.max(MIN_KILOGRAMS, next))))
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        className="size-12 rounded-full"
        aria-label="Menos 0,05 kg"
        disabled={isUnreadable}
        onClick={() => shift(-1)}
      >
        <Minus aria-hidden />
      </Button>
      <div className="relative min-w-0 flex-1 rounded-2xl border border-input bg-card transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
        <Input
          id="weight-kilograms"
          type="number"
          inputMode="decimal"
          step="0.01"
          required
          aria-label="Peso (kg)"
          aria-invalid={invalid}
          aria-describedby={describedBy}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          onFocus={(event) => event.target.select()}
          className="h-16 rounded-2xl border-0 bg-transparent px-8 text-center text-3xl min-[360px]:text-4xl font-semibold tabular-nums shadow-none [appearance:textfield] focus-visible:ring-0 md:text-4xl dark:bg-transparent [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-sm text-muted-foreground">kg</span>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        className="size-12 rounded-full"
        aria-label="Mais 0,05 kg"
        disabled={isUnreadable}
        onClick={() => shift(1)}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  )
}
