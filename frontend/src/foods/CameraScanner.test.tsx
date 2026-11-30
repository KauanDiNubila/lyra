import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, nutella } from '../diary/testSupport.ts'
import { calls, fetchMock } from '../session/testSupport.ts'
import { BarcodeLookup } from './BarcodeLookup.tsx'
import { cameraProblem } from './barcodeScanner.ts'

const scanner = vi.hoisted(() => ({ detect: vi.fn<(video: HTMLVideoElement) => Promise<string | null>>() }))

vi.mock('./barcodeScanner.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./barcodeScanner.ts')>()),
  createWebScanner: async () => scanner,
}))

const stopTrack = vi.fn()
const getUserMedia = vi.fn<MediaDevices['getUserMedia']>()

function renderLookup(onFound = vi.fn()) {
  render(<BarcodeLookup onFound={onFound} whenNotFound={null} />)
  fireEvent.click(screen.getByRole('button', { name: 'Ler com a câmera' }))
  return onFound
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  scanner.detect.mockReset()
  stopTrack.mockReset()
  getUserMedia.mockReset()
  getUserMedia.mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] } as unknown as MediaStream)
  vi.stubGlobal('navigator', { ...navigator, mediaDevices: { getUserMedia } })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  fetchMock.mockReset()
  fetchMock.mockResolvedValue(jsonResponse(nutella))
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('cameraProblem', () => {
  it('explains a denied permission and a missing camera', () => {
    expect(cameraProblem(new DOMException('denied', 'NotAllowedError'))).toMatch(/^Sem permissão/)
    expect(cameraProblem(new DOMException('none', 'NotFoundError'))).toMatch(/^Nenhuma câmera/)
    expect(cameraProblem(new Error('boom'))).toBe('Não foi possível abrir a câmera. Digite o código.')
  })
})

describe('reading the barcode with the camera', () => {
  it('opens the back camera, reads the code, stops the camera and looks the product up', async () => {
    scanner.detect.mockResolvedValueOnce(null).mockResolvedValue('7891000100103')
    const onFound = renderLookup()
    await waitFor(() => expect(screen.queryByLabelText('Abrindo a câmera')).not.toBeInTheDocument())

    await act(async () => vi.advanceTimersByTimeAsync(600))

    await waitFor(() => expect(onFound).toHaveBeenCalledWith(nutella))
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: { ideal: 'environment' } }, audio: false })
    expect(stopTrack).toHaveBeenCalled()
    expect(calls('/api/foods/barcode/7891000100103')).toHaveLength(1)
    expect(screen.getByLabelText('Código de barras')).toHaveValue('7891000100103')
  })

  it('explains a denied permission and lets the user type the code', async () => {
    getUserMedia.mockRejectedValue(new DOMException('denied', 'NotAllowedError'))
    renderLookup()

    expect(await screen.findByText(/^Sem permissão para usar a câmera/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Digitar o código' }))

    expect(screen.getByLabelText('Código de barras')).toBeInTheDocument()
  })

  it('stops the camera when the user goes back to typing', async () => {
    scanner.detect.mockResolvedValue(null)
    renderLookup()
    await waitFor(() => expect(screen.queryByLabelText('Abrindo a câmera')).not.toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Digitar o código' }))

    expect(stopTrack).toHaveBeenCalled()
    expect(screen.getByLabelText('Código de barras')).toBeInTheDocument()
  })

  it('says so when the browser cannot open a camera', () => {
    vi.stubGlobal('navigator', { ...navigator, mediaDevices: undefined })
    renderLookup()

    expect(screen.getByText('Este navegador não abre a câmera. Digite o código.')).toBeInTheDocument()
  })
})
