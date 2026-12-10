import { useState } from 'react'
import { parseNumber } from '../numbers.ts'
import type { Measure } from './foodApi.ts'
import { sameMeasure, switchMeasure, toAmount, toCount } from './measures.ts'

type Quantity = { amount: number | null; measure: Measure | null }

type Measured = Quantity & { countText: string; entered: Quantity }

function measured(amount: number | null, measure: Measure | null, entered: Quantity = { amount, measure }): Measured {
  return { amount, measure, entered, countText: amount === null ? '' : String(toCount(amount, measure)) }
}

function amountIn(measure: Measure | null, entered: Quantity): number | null {
  if (entered.amount === null || sameMeasure(measure, entered.measure)) return entered.amount
  return switchMeasure(entered.amount, measure)
}

export function useMeasuredAmount(
  initialAmount: number | null,
  initialMeasure: Measure | null,
  onChange?: (amount: number | null, measure: Measure | null) => void,
) {
  const [state, setState] = useState(() => measured(initialAmount, initialMeasure))

  function apply(next: Measured) {
    setState(next)
    onChange?.(next.amount, next.measure)
  }

  function show(amount: number | null, measure: Measure | null) {
    apply(measured(amount, measure))
  }

  function typeCount(countText: string) {
    const count = parseNumber(countText)
    const amount = count === null ? null : toAmount(count, state.measure)
    apply({ amount, measure: state.measure, countText, entered: { amount, measure: state.measure } })
  }

  function changeMeasure(next: Measure | null) {
    apply(measured(amountIn(next, state.entered), next, state.entered))
  }

  return { ...state, show, typeCount, changeMeasure }
}
