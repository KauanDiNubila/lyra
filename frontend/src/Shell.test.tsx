import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.tsx'
import { jsonResponse } from './diary/testSupport.ts'
import { calls, fetchMock, USER } from './session/testSupport.ts'
import { setDesktop } from './mediaQueryTestSupport.ts'
import { tabFromHash } from './useHashTab.ts'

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

describe('tabFromHash', () => {
  it('reads a known tab and falls back to today', () => {
    expect(tabFromHash('#plano')).toBe('plano')
    expect(tabFromHash('#peso')).toBe('peso')
    expect(tabFromHash('')).toBe('hoje')
    expect(tabFromHash('#unknown')).toBe('hoje')
  })
})

describe('the navigation', () => {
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

describe('the account sheet', () => {
  it('shows who is signed in', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Conta' }))

    expect(await screen.findByText('ana@example.com')).toBeInTheDocument()
  })

  it('downloads the export', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:lyra')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Conta' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Exportar meus dados' }))

    await waitFor(() => expect(calls('/api/me/export')).toHaveLength(1))
  })

  it('deletes the account only after the confirmation', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Conta' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir conta' }))

    expect(await screen.findByText('Excluir a conta?')).toBeInTheDocument()
    expect(calls('/api/me', 'DELETE')).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Excluir para sempre' }))

    expect(await screen.findByRole('link', { name: 'Entrar com Google' })).toBeInTheDocument()
    expect(calls('/api/me', 'DELETE')).toHaveLength(1)
  })

  it('keeps the account when the user cancels', async () => {
    render(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Conta' }))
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
    fireEvent.click(await screen.findByRole('button', { name: 'Conta' }))
    const dark = await screen.findByRole('radio', { name: 'Escuro' })

    fireEvent.click(dark)

    await waitFor(() => expect(document.documentElement).toHaveClass('dark'))
    expect(localStorage.getItem('lyra-theme')).toBe('dark')
    expect(screen.getByRole('radio', { name: 'Escuro' })).toBeChecked()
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
