import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { WeightStepper } from './WeightStepper.tsx'

function renderStepper(text: string, onChange = vi.fn()) {
  render(<WeightStepper text={text} invalid={false} describedBy="hint" onChange={onChange} />)
  return onChange
}

describe('WeightStepper', () => {
  it('steps by a tenth of a kilogram', () => {
    const onChange = renderStepper('82.3')

    fireEvent.click(screen.getByRole('button', { name: 'Mais 0,1 kg' }))
    fireEvent.click(screen.getByRole('button', { name: 'Menos 0,1 kg' }))

    expect(onChange).toHaveBeenNthCalledWith(1, '82.4')
    expect(onChange).toHaveBeenNthCalledWith(2, '82.2')
  })

  it('starts from 70 kg when there is nothing yet', () => {
    const onChange = renderStepper('')

    fireEvent.click(screen.getByRole('button', { name: 'Mais 0,1 kg' }))

    expect(onChange).toHaveBeenCalledWith('70.1')
  })

  it('does not step a text it cannot read, instead of starting over from 70 kg', () => {
    const onChange = renderStepper('abc')

    expect(screen.getByRole('button', { name: 'Mais 0,1 kg' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Menos 0,1 kg' })).toBeDisabled()
    expect(onChange).not.toHaveBeenCalled()
  })
})
