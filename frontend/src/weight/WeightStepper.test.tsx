import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { WeightStepper } from './WeightStepper.tsx'

function renderStepper(text: string, onChange = vi.fn()) {
  render(<WeightStepper text={text} invalid={false} describedBy="hint" onChange={onChange} />)
  return onChange
}

describe('WeightStepper', () => {
  it('steps by 0.05 kg and writes two decimals', () => {
    const onChange = renderStepper('82.3')

    fireEvent.click(screen.getByRole('button', { name: 'Mais 0,05 kg' }))
    fireEvent.click(screen.getByRole('button', { name: 'Menos 0,05 kg' }))

    expect(onChange).toHaveBeenNthCalledWith(1, '82.35')
    expect(onChange).toHaveBeenNthCalledWith(2, '82.25')
  })

  it('keeps the second decimal when stepping', () => {
    const onChange = renderStepper('82.55')

    fireEvent.click(screen.getByRole('button', { name: 'Mais 0,05 kg' }))

    expect(onChange).toHaveBeenCalledWith('82.60')
  })

  it('accepts two decimals in the field', () => {
    renderStepper('82.55')

    expect(screen.getByRole<HTMLInputElement>('spinbutton').validity.stepMismatch).toBe(false)
  })

  it('selects the whole value on focus, so typing replaces it', () => {
    renderStepper('82.3')
    const field = screen.getByRole<HTMLInputElement>('spinbutton')
    const select = vi.spyOn(field, 'select')

    fireEvent.focus(field)

    expect(select).toHaveBeenCalled()
  })

  it('starts from 70 kg when there is nothing yet', () => {
    const onChange = renderStepper('')

    fireEvent.click(screen.getByRole('button', { name: 'Mais 0,05 kg' }))

    expect(onChange).toHaveBeenCalledWith('70.05')
  })

  it('does not step a text it cannot read, instead of starting over from 70 kg', () => {
    const onChange = renderStepper('abc')

    expect(screen.getByRole('button', { name: 'Mais 0,05 kg' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Menos 0,05 kg' })).toBeDisabled()
    expect(onChange).not.toHaveBeenCalled()
  })
})
