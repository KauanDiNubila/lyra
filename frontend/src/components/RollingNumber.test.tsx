import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RollingNumber } from './RollingNumber.tsx'

function digit(container: HTMLElement, position: number): HTMLElement {
  return container.querySelectorAll<HTMLElement>('[aria-hidden]')[position]
}

describe('RollingNumber', () => {
  it('reads the whole number once and does not roll when it first appears', () => {
    const { container } = render(<RollingNumber value={150} text="150" />)

    expect(screen.getByText('150')).toHaveClass('sr-only')
    expect(container.querySelectorAll('.animate-in')).toHaveLength(0)
  })

  it('rolls in only the digit that changed, from below when it goes up and from above when it goes down', () => {
    const { container, rerender } = render(<RollingNumber value={150} text="150" />)
    const hundreds = digit(container, 0)

    rerender(<RollingNumber value={160} text="160" />)

    expect(digit(container, 0)).toBe(hundreds)
    expect(digit(container, 0)).not.toHaveClass('animate-in')
    expect(digit(container, 1)).toHaveTextContent('6')
    expect(digit(container, 1)).toHaveClass('slide-in-from-bottom-[70%]')

    rerender(<RollingNumber value={140} text="140" />)

    expect(digit(container, 0)).toBe(hundreds)
    expect(digit(container, 1)).toHaveTextContent('4')
    expect(digit(container, 1)).toHaveClass('slide-in-from-top-[70%]')
  })
})
