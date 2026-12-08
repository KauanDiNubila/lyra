import { useState } from 'react'
import { parseNumber } from '../numbers.ts'
import type { Measure } from './foodApi.ts'
import { switchMeasure, toAmount, toCount } from './measures.ts'

type Measured = { amount: number | null; measure: Measure | null; countText: string }

function measured(amount: number | null, measure: Measure | null): Measured {
  return { amount, measure, countText: amount === null ? '' : String(toCount(amount, measure)) }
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
    apply({ amount: count === null ? null : toAmount(count, state.measure), measure: state.measure, countText })
  }

  function changeMeasure(next: Measure | null) {
    show(state.amount === null ? null : switchMeasure(state.amount, next), next)
  }

  return { ...state, show, typeCount, changeMeasure }
}
