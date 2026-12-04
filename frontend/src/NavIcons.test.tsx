import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CalendarIcon, PlanIcon, ProfileIcon, WeightIcon } from './NavIcons.tsx'

describe.each([
  ['CalendarIcon', CalendarIcon],
  ['PlanIcon', PlanIcon],
  ['WeightIcon', WeightIcon],
])('%s', (_, Icon) => {
  it('draws only the outline by default', () => {
    const { container } = render(<Icon />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('fill', 'none')
    expect(svg).toHaveAttribute('stroke', 'currentColor')
    expect(container.querySelector('mask')).toBeNull()
  })

  it('fills the shape and cuts the details out of it when filled', () => {
    const { container } = render(<Icon weight="fill" />)
    const mask = container.querySelector('mask')!
    expect(container.querySelector('svg')).toHaveAttribute('fill', 'currentColor')
    expect(container.querySelector(`[mask="url(#${mask.id})"]`)).not.toBeNull()
  })

  it('gives each filled icon its own mask', () => {
    const { container } = render(
      <>
        <Icon weight="fill" />
        <Icon weight="fill" />
      </>,
    )
    const [first, second] = container.querySelectorAll('mask')
    expect(first.id).not.toBe(second.id)
  })
})

describe('ProfileIcon', () => {
  it('draws only the outline by default', () => {
    const { container } = render(<ProfileIcon />)
    expect(container.querySelector('svg')).toHaveAttribute('fill', 'none')
  })

  it('fills the shape when filled', () => {
    const { container } = render(<ProfileIcon weight="fill" />)
    expect(container.querySelector('svg')).toHaveAttribute('fill', 'currentColor')
  })
})
