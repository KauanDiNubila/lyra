import type { User } from '../session/sessionApi.ts'
import type { Weight } from '../weight/weightApi.ts'

const USER: User = { id: 'mock-user', email: 'demo@lyra.app', name: 'Demo Lyra' }

type MockState = {
  signedIn: boolean
  weights: Weight[]
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function problem(status: number, title: string, detail: string): Response {
  return json({ status, title, detail }, status)
}

export function createMockFetch(state: MockState): typeof fetch {
  return async (input, init) => {
    const path = String(input)
    const method = (init?.method ?? 'GET').toUpperCase()

    if (path === '/api/logout') {
      state.signedIn = false
      return new Response(null, { status: 204 })
    }
    if (!state.signedIn) return problem(401, 'Unauthorized', 'Sign in to use the API')

    if (path === '/api/me' && method === 'DELETE') {
      state.signedIn = false
      return new Response(null, { status: 204 })
    }
    if (path === '/api/me') return json(USER)
    if (path === '/api/me/export') return json({ account: USER, weights: state.weights })

    if (path === '/api/weights') return json(state.weights)
    const weightDate = path.match(/^\/api\/weights\/(\d{4}-\d{2}-\d{2})$/)?.[1]
    if (weightDate && method === 'PUT') {
      const { kilograms } = JSON.parse(String(init?.body)) as { kilograms: number }
      const weight = { date: weightDate, kilograms }
      state.weights = [...state.weights.filter((item) => item.date !== weightDate), weight].sort((a, b) =>
        a.date.localeCompare(b.date),
      )
      return json(weight)
    }
    if (weightDate && method === 'DELETE') {
      if (!state.weights.some((item) => item.date === weightDate)) return problem(404, 'Not found', 'Weight not found')
      state.weights = state.weights.filter((item) => item.date !== weightDate)
      return new Response(null, { status: 204 })
    }

    return problem(404, 'Not found', `Mock has no ${method} ${path}`)
  }
}

export function installMockApi(): void {
  window.fetch = createMockFetch({
    signedIn: true,
    weights: [
      { date: '2026-11-24', kilograms: 83.1 },
      { date: '2026-11-27', kilograms: 82.4 },
      { date: '2026-11-30', kilograms: 81.9 },
    ],
  })
}
