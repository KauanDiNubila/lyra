import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { RollingNumber } from '@/components/RollingNumber'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { MeasurementUnit } from '../foods/foodApi.ts'
import { unitLabels } from '../foods/formatNutrients.ts'
import { parseNumber } from '../numbers.ts'

type Props = {
  id: string
  amountText: string
  unit: MeasurementUnit
  onChange: (amountText: string) => void
}

export function QuantityStepper({ id, amountText, unit, onChange }: Props) {
  const [isTyping, setIsTyping] = useState(false)
  const amount = parseNumber(amountText)
  const showsRolling = !isTyping && amount !== null

  function shift(direction: 1 | -1) {
    const decimals = amountText.split('.')[1]?.length ?? 0
    const next = Math.max(0, Number(((amount ?? 0) + direction).toFixed(decimals)))
    onChange(String(next))
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="shrink-0"
        aria-label={`Menos 1 ${unitLabels[unit]}`}
        disabled={amount === null || amount <= 0}
        onClick={() => shift(-1)}
      >
        <Minus aria-hidden />
      </Button>
      <div className="relative min-w-0 flex-1">
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          value={amountText}
          onFocus={() => setIsTyping(true)}
          onBlur={() => setIsTyping(false)}
          onChange={(event) => onChange(event.target.value)}
          className={`text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${showsRolling ? 'text-transparent' : ''}`}
        />
        {showsRolling && (
          <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center text-base md:text-sm">
            <RollingNumber value={amount} text={amountText} />
          </span>
        )}
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="shrink-0"
        aria-label={`Mais 1 ${unitLabels[unit]}`}
        onClick={() => shift(1)}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  )
}
