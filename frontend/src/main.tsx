import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { flushPendingWrites } from './offline/pendingWrites.ts'
import { reloadOnceOnPreloadError } from './preloadRecovery.ts'
import { trackVisualViewport } from './keyboardInset.ts'

window.addEventListener('vite:preloadError', (event) => reloadOnceOnPreloadError(event, () => window.location.reload()))
window.addEventListener('online', () => void flushPendingWrites())
void flushPendingWrites()

if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('mock')) {
  const { installMockApi } = await import('./dev/mockApi.ts')
  installMockApi()
}

trackVisualViewport()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
