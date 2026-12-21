import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { USER } from './testSupport.ts'
import { UserAvatar } from './UserAvatar.tsx'

const PICTURE = 'https://lh3.googleusercontent.com/a/ana'

describe('UserAvatar', () => {
  it('shows the first letter of the name when there is no picture', () => {
    const { container } = render(<UserAvatar user={USER} />)

    expect(container).toHaveTextContent('A')
    expect(container.querySelector('img')).toBeNull()
  })

  it('shows the picture Google sent, without sending the referrer and in a way the service worker can save', () => {
    const { container } = render(<UserAvatar user={{ ...USER, pictureUrl: PICTURE }} />)

    const image = container.querySelector('img')
    expect(image).toHaveAttribute('src', PICTURE)
    expect(image).toHaveAttribute('referrerpolicy', 'no-referrer')
    expect(image).toHaveAttribute('crossorigin', 'anonymous')
  })

  it('falls back to the letter when the picture cannot be loaded', () => {
    const { container } = render(<UserAvatar user={{ ...USER, pictureUrl: PICTURE }} />)

    fireEvent.error(container.querySelector('img')!)

    expect(container.querySelector('img')).toBeNull()
    expect(container).toHaveTextContent('A')
  })
})
