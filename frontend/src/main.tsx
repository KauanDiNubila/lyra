import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { reloadOnceOnPreloadError } from './preloadRecovery.ts'

window.addEventListener('vite:preloadError', (event) => reloadOnceOnPreloadError(event, () => window.location.reload()))

if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('mock')) {
  const { installMockApi } = await import('./dev/mockApi.ts')
  installMockApi()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
