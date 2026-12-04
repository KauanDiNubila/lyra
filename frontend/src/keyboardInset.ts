type Viewport = Pick<VisualViewport, 'height' | 'offsetTop' | 'addEventListener'>

export function trackVisualViewport(viewport: Viewport | null = window.visualViewport, root: HTMLElement = document.documentElement): void {
  if (!viewport) return
  const update = () => {
    const keyboard = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
    root.style.setProperty('--visual-height', `${viewport.height}px`)
    root.style.setProperty('--keyboard-inset', `${keyboard}px`)
  }
  update()
  viewport.addEventListener('resize', update)
  viewport.addEventListener('scroll', update)
}
