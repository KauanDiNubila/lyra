import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.tsx'
import { jsonResponse } from './diary/testSupport.ts'
import { calls, fetchMock, USER } from './session/testSupport.ts'
import { setDesktop } from './mediaQueryTestSupport.ts'
import { subpageFromHash, tabFromHash } from './useHashTab.ts'

beforeEach(() => {
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (url, init) => {
    const path = String(url)
    if (path === '/api/me' && init?.method === 'DELETE') return new Response(null, { status: 204 })
    if (path === '/api/me') return jsonResponse(USER)
    if (path === '/api/me/export') return new Response('{}')
    return jsonResponse([])
  })
  vi.stubGlobal('fetch', fetchMock)
  window.history.replaceState(null, '', '/')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  window.history.replaceState(null, '', '/')
})

async function openProfile() {
  await screen.findByRole('heading', { name: 'Hoje' })
  act(() => {
    window.location.hash = '#perfil'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
  await screen.findByRole('heading', { name: 'Perfil' })
}

describe('tabFromHash', () => {
  it('reads a known tab and falls back to today', () => {
    expect(tabFromHash('#plano')).toBe('plano')
    expect(tabFromHash('#peso')).toBe('peso')
    expect(tabFromHash('#perfil')).toBe('perfil')
    expect(tabFromHash('#perfil/editar')).toBe('perfil')
    expect(subpageFromHash('#perfil/editar')).toBe('editar')
    expect(subpageFromHash('#perfil')).toBeNull()
    expect(tabFromHash('')).toBe('hoje')
    expect(tabFromHash('#unknown')).toBe('hoje')
  })
})

describe('the navigation', () => {
  it('hides the bottom bar while the food search page is open on a phone', async () => {
    window.history.replaceState(null, '', '/#hoje/adicionar')
    render(<App />)

    expect(await screen.findByRole('region', { name: 'Adicionar ao diário' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Principal' })).not.toBeInTheDocument()
  })

  it('opens on today and marks it as the current tab', async () => {
    render(<App />)

    const nav = await screen.findByRole('navigation', { name: 'Principal' })
    expect(within(nav).getByRole('link', { name: 'Hoje' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Peso' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('heading', { name: 'Hoje' })).toBeInTheDocument()
  })

  it('shows the screen of the tab in the address', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Hoje' })

    act(() => {
      window.location.hash = '#peso'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    expect(await screen.findByRole('heading', { name: 'Peso' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Peso' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('the profile page', () => {
  it('shows who is signed in', async () => {
    render(<App />)
    await openProfile()

    expect(await screen.findByText('ana@example.com')).toBeInTheDocument()
  })

  it('opens the edit page as a page of its own, with a way back', async () => {
    render(<App />)
    await openProfile()

    fireEvent.click(screen.getByRole('link', { name: 'Editar perfil' }))

    expect(await screen.findByRole('heading', { name: 'Editar perfil' })).toBeInTheDocument()
    expect(screen.getByText('Ana Souza')).toBeInTheDocument()
    expect(screen.getByText('ana@example.com')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar para o perfil' })).toHaveAttribute('href', '#perfil')
  })

  it('brings the list back from the left when the user returns from a page, and not on the first visit', async () => {
    render(<App />)
    await openProfile()
    expect(screen.getByRole('heading', { name: 'Perfil' }).parentElement).not.toHaveClass('enter-from-left')

    act(() => {
      window.location.hash = '#perfil/editar'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(await screen.findByRole('heading', { name: 'Editar perfil' })).toBeInTheDocument()
    act(() => {
      window.location.hash = '#perfil'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    expect(await screen.findByRole('heading', { name: 'Perfil' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Perfil' }).parentElement).toHaveClass('enter-from-left')
  })

  it('downloads the export', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:lyra')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    render(<App />)
    await openProfile()

    fireEvent.click(await screen.findByRole('button', { name: 'Exportar meus dados' }))

    await waitFor(() => expect(calls('/api/me/export')).toHaveLength(1))
  })

  it('deletes the account only after the confirmation', async () => {
    render(<App />)
    await openProfile()
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir conta' }))

    expect(await screen.findByText('Excluir a conta?')).toBeInTheDocument()
    expect(calls('/api/me', 'DELETE')).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Excluir para sempre' }))

    expect(await screen.findByRole('link', { name: 'Continuar com Google' })).toBeInTheDocument()
    expect(calls('/api/me', 'DELETE')).toHaveLength(1)
  })

  it('keeps the account when the user cancels', async () => {
    render(<App />)
    await openProfile()
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir conta' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByText('Excluir a conta?')).not.toBeInTheDocument())
    expect(calls('/api/me', 'DELETE')).toHaveLength(0)
  })
})

describe('the theme', () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })

  it('switches to dark and remembers the choice', async () => {
    render(<App />)
    await openProfile()
    fireEvent.click(screen.getByRole('button', { name: /^Aparência/ }))
    const dark = await screen.findByRole('radio', { name: /^Escuro/ })

    fireEvent.click(dark)

    await waitFor(() => expect(document.documentElement).toHaveClass('dark'))
    expect(localStorage.getItem('lyra-theme')).toBe('dark')
    expect(screen.getByRole('radio', { name: /^Escuro/ })).toBeChecked()
  })
})

describe('changing tabs', () => {
  function goTo(hash: string) {
    act(() => {
      window.location.hash = hash
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
  }

  it('does not animate the first screen', async () => {
    render(<App />)
    const heading = await screen.findByRole('heading', { name: 'Hoje' })

    expect(heading.closest('main')!.firstElementChild).not.toHaveClass('animate-in')
  })

  it('brings the new screen from the side of its tab', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Hoje' })

    goTo('#peso')
    const peso = await screen.findByRole('heading', { name: 'Peso' })
    expect(peso.closest('main')!.firstElementChild).toHaveClass('enter-from-right')

    goTo('#plano')
    const plano = await screen.findByRole('heading', { name: 'Plano' })
    expect(plano.closest('main')!.firstElementChild).toHaveClass('enter-from-left')
  })
})

describe('the account menu on a desktop', () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })

  async function openMenu() {
    setDesktop(true)
    render(<App />)
    fireEvent.keyDown(await screen.findByRole('button', { name: 'Conta' }), { key: 'ArrowDown' })
    return screen.findByRole('menu')
  }

  it('opens a menu instead of a panel and changes the theme', async () => {
    const menu = await openMenu()

    expect(within(menu).getByText('ana@example.com')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'Escuro' }))

    await waitFor(() => expect(document.documentElement).toHaveClass('dark'))
  })

  it('deletes the account only after the confirmation', async () => {
    const menu = await openMenu()

    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Excluir conta' }))
    expect(await screen.findByText('Excluir a conta?')).toBeInTheDocument()
    expect(calls('/api/me', 'DELETE')).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Excluir para sempre' }))

    await waitFor(() => expect(calls('/api/me', 'DELETE')).toHaveLength(1))
  })
})
