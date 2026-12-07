export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export class NetworkError extends Error {}

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS']
const unauthorizedListeners = new Set<() => void>()

export function onUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener)
  return () => {
    unauthorizedListeners.delete(listener)
  }
}

function csrfToken(): string | null {
  const cookie = document.cookie.split('; ').find((entry) => entry.startsWith('XSRF-TOKEN='))
  return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : null
}

function withCsrfToken(init: RequestInit): RequestInit {
  const method = (init.method ?? 'GET').toUpperCase()
  const token = SAFE_METHODS.includes(method) ? null : csrfToken()
  if (!token) return init
  const headers = new Headers(init.headers)
  headers.set('X-XSRF-TOKEN', token)
  return { ...init, headers }
}

export async function send(url: string, init: RequestInit = {}): Promise<Response> {
  let response: Response
  try {
    response = await fetch(url, withCsrfToken(init))
  } catch (cause) {
    if (init.signal?.aborted) throw cause
    throw new NetworkError('Sem conexão com o servidor. Verifique a internet e tente de novo.')
  }
  if (response.status === 401) unauthorizedListeners.forEach((listener) => listener())
  return response
}

export async function ensureOk(response: Response): Promise<void> {
  if (response.ok) return
  const problem = await response.json().catch(() => null)
  throw new ApiError(
    problem?.detail ?? `O servidor não conseguiu responder (erro ${response.status}). Tente de novo.`,
    response.status,
  )
}

export async function readJson<T>(response: Response): Promise<T> {
  await ensureOk(response)
  return response.json() as Promise<T>
}

const REVOKE_DELAY_MS = 1000

export async function downloadFile(url: string, fileName: string): Promise<void> {
  const response = await send(url)
  await ensureOk(response)
  const objectUrl = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(objectUrl), REVOKE_DELAY_MS)
}

export function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause)
}
