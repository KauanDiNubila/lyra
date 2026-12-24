import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useMeasuredAmount } from './useMeasuredAmount.ts'

const unit = { name: 'unidade', pluralName: 'unidades', amount: 45 }
const spoon = { name: 'colher', pluralName: 'colheres', amount: 30 }

describe('switching the measure of a quantity', () => {
  it('gives back the exact amount when returning to the measure it was entered in', () => {
    const { result } = renderHook(() => useMeasuredAmount(100, null))

    act(() => result.current.changeMeasure(unit))
    expect(result.current.amount).toBe(90)
    act(() => result.current.changeMeasure(spoon))
    expect(result.current.amount).toBe(90)
    act(() => result.current.changeMeasure(null))
    expect(result.current.amount).toBe(100)
  })

  it('keeps a fraction of a measure after going to grams and back', () => {
    const { result } = renderHook(() => useMeasuredAmount(67.5, unit))

    act(() => result.current.changeMeasure(null))
    act(() => result.current.changeMeasure(unit))

    expect(result.current.countText).toBe('1.5')
  })

  it('refuses to type a broken count and keeps the last valid one', () => {
    const { result } = renderHook(() => useMeasuredAmount(45, unit))

    act(() => result.current.typeCount('2'))
    act(() => result.current.typeCount('2.2'))
    expect(result.current.countText).toBe('2')
    expect(result.current.amount).toBe(90)

    act(() => result.current.typeCount('2.5'))
    expect(result.current.amount).toBe(112.5)
  })

  it('goes back to the last valid count when the browser reports a lone decimal point as empty', () => {
    const { result } = renderHook(() => useMeasuredAmount(45, unit))

    act(() => result.current.typeCount('2'))
    act(() => result.current.typeCount(''))
    expect(result.current.amount).toBeNull()
    act(() => result.current.typeCount('2.2'))

    expect(result.current.countText).toBe('2')
    expect(result.current.amount).toBe(90)
  })

  it('opens an old broken count in the closest whole or half', () => {
    const { result } = renderHook(() => useMeasuredAmount(100, unit))

    expect(result.current.countText).toBe('2')
    expect(result.current.amount).toBe(90)
  })

  it('accepts any grams when there is no measure', () => {
    const { result } = renderHook(() => useMeasuredAmount(100, null))

    act(() => result.current.typeCount('102.3'))

    expect(result.current.amount).toBe(102.3)
  })

  it('starts from the last typed amount', () => {
    const { result } = renderHook(() => useMeasuredAmount(100, null))

    act(() => result.current.changeMeasure(unit))
    act(() => result.current.typeCount('3'))
    act(() => result.current.changeMeasure(null))

    expect(result.current.amount).toBe(135)
  })
})
