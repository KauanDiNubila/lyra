import { describe, expect, it } from 'vitest'
import { trackVisualViewport } from './keyboardInset.ts'

class FakeViewport extends EventTarget {
  height = window.innerHeight
  offsetTop = 0
}

describe('trackVisualViewport', () => {
  it('exposes the visible height and the space the keyboard takes', () => {
    const viewport = new FakeViewport()
    const root = document.createElement('div')
    trackVisualViewport(viewport, root)
    expect(root.style.getPropertyValue('--keyboard-inset')).toBe('0px')

    viewport.height = window.innerHeight - 300
    viewport.offsetTop = 20
    viewport.dispatchEvent(new Event('resize'))

    expect(root.style.getPropertyValue('--visual-height')).toBe(`${window.innerHeight - 300}px`)
    expect(root.style.getPropertyValue('--keyboard-inset')).toBe('280px')
  })

  it('does nothing where the browser has no visual viewport', () => {
    const root = document.createElement('div')
    trackVisualViewport(null, root)
    expect(root.style.getPropertyValue('--keyboard-inset')).toBe('')
  })
})
