import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '../diary/testSupport.ts'
import { EditProfilePage } from './EditProfilePage.tsx'
import { calls, fetchMock, USER } from './testSupport.ts'

vi.mock('./pictureCrop.ts', () => ({
  resizeToSquareJpeg: vi.fn(async () => new Blob(['jpeg'], { type: 'image/jpeg' })),
}))

const refreshUser = vi.fn()

function choose(file: File) {
  fireEvent.change(screen.getByLabelText('Escolher foto'), { target: { files: [file] } })
}

beforeEach(() => {
  fetchMock.mockReset()
  refreshUser.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('EditProfilePage', () => {
  it('says that name and e-mail come from Google and links to the Google account', () => {
    render(<EditProfilePage user={USER} refreshUser={refreshUser} />)

    expect(screen.getByText(/só mudam por lá/)).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'Gerenciar conta do Google' })
    expect(link).toHaveAttribute('href', 'https://myaccount.google.com/personal-info')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('sends the chosen photo as a JPEG and asks for the user again', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    render(<EditProfilePage user={USER} refreshUser={refreshUser} />)

    choose(new File(['raw'], 'photo.heic', { type: 'image/heic' }))

    await waitFor(() => expect(refreshUser).toHaveBeenCalledTimes(1))
    const [url, init] = calls('/api/me/picture', 'PUT')[0]
    expect(url).toBe('/api/me/picture')
    expect(new Headers(init?.headers).get('Content-Type')).toBe('image/jpeg')
    expect(init?.body).toBeInstanceOf(Blob)
  })

  it('shows what the server refused and does not ask for the user again', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ detail: 'The picture must be a JPEG image' }, 400))
    render(<EditProfilePage user={USER} refreshUser={refreshUser} />)

    choose(new File(['raw'], 'photo.jpg', { type: 'image/jpeg' }))

    expect(await screen.findByText('Não foi possível trocar a foto')).toBeInTheDocument()
    expect(screen.getByText('The picture must be a JPEG image')).toBeInTheDocument()
    expect(refreshUser).not.toHaveBeenCalled()
  })

  it('offers to remove the photo only when there is a photo of its own', async () => {
    const { rerender } = render(<EditProfilePage user={USER} refreshUser={refreshUser} />)
    expect(screen.queryByRole('button', { name: 'Remover foto' })).not.toBeInTheDocument()

    rerender(<EditProfilePage user={{ ...USER, pictureUrl: '/api/me/picture?v=1', hasCustomPicture: true }} refreshUser={refreshUser} />)
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    fireEvent.click(screen.getByRole('button', { name: 'Remover foto' }))

    await waitFor(() => expect(refreshUser).toHaveBeenCalledTimes(1))
    expect(calls('/api/me/picture', 'DELETE')).toHaveLength(1)
  })
})
