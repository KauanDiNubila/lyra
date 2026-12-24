import { useState } from 'react'
import { parseNumber } from '../numbers.ts'
import type { Measure } from './foodApi.ts'
import { closestWholeOrHalf, isWholeOrHalf, sameMeasure, switchMeasure, toAmount, toCount } from './measures.ts'

type Quantity = { amount: number | null; measure: Measure | null }

type Measured = Quantity & { countText: string; entered: Quantity }

function amountIn(measure: Measure | null, entered: Quantity): number | null {
  if (entered.amount === null) return null
  if (sameMeasure(measure, entered.measure)) return closestWholeOrHalf(entered.amount, measure)
  return switchMeasure(entered.amount, measure)
}

function shownIn(measure: Measure | null, entered: Quantity): Measured {
  const amount = amountIn(measure, entered)
  return { amount, measure, entered, countText: amount === null ? '' : String(toCount(amount, measure)) }
}

export function useMeasuredAmount(
  initialAmount: number | null,
  initialMeasure: Measure | null,
  onChange?: (amount: number | null, measure: Measure | null) => void,
) {
  const [state, setState] = useState(() => shownIn(initialMeasure, { amount: initialAmount, measure: initialMeasure }))

  function apply(next: Measured) {
    setState(next)
    onChange?.(next.amount, next.measure)
  }

  function show(amount: number | null, measure: Measure | null) {
    apply(shownIn(measure, { amount, measure }))
  }

  function typeCount(countText: string) {
    const count = parseNumber(countText)
    if (count === null) {
      apply({ ...state, amount: null, countText })
      return
    }
    if (state.measure && !isWholeOrHalf(count)) {
      goBackToLastValid()
      return
    }
    const amount = toAmount(count, state.measure)
    apply({ amount, measure: state.measure, countText, entered: { amount, measure: state.measure } })
  }

  function goBackToLastValid() {
    apply(shownIn(state.measure, state.entered))
  }

  function changeMeasure(next: Measure | null) {
    apply(shownIn(next, state.entered))
  }

  return { ...state, show, typeCount, changeMeasure }
}
