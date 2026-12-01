import { CalendarDays, ClipboardList, Scale, type LucideIcon } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { TodayPage } from './diary/TodayPage.tsx'
import { PlansPage } from './plans/PlansPage.tsx'
import { AccountSheet } from './session/AccountSheet.tsx'
import { LoginPage } from './session/LoginPage.tsx'
import { useSession } from './session/useSession.ts'
import { useTheme } from './theme.ts'
import { useHashTab, type Tab } from './useHashTab.ts'
import { WeightPage } from './weight/WeightPage.tsx'

const NAV: { tab: Tab; label: string; icon: LucideIcon }[] = [
  { tab: 'hoje', label: 'Hoje', icon: CalendarDays },
  { tab: 'plano', label: 'Plano', icon: ClipboardList },
  { tab: 'peso', label: 'Peso', icon: Scale },
]

function App() {
  const { session, retry, signOut, deleteAccount } = useSession()
  const tab = useHashTab()
  const theme = useTheme()

  if (session.status === 'loading') {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <Spinner className="size-6 text-muted-foreground" aria-label="Carregando a sessão" />
      </main>
    )
  }
  if (session.status === 'error') {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-4 px-6">
        <ErrorAlert title="Não foi possível abrir o app">{session.message}</ErrorAlert>
        <Button variant="outline" onClick={retry}>
          Tentar de novo
        </Button>
      </main>
    )
  }
  if (session.status === 'signed-out') return <LoginPage />

  return (
    <div className="min-h-dvh pb-28 md:pb-0 md:pl-60">
      <header className="sticky top-0 z-10 md:fixed md:inset-y-0 md:left-0 md:w-60">
        <div aria-hidden className="glass absolute inset-0 -z-10 border-x-0 border-t-0 md:border-y-0 md:border-r md:border-l-0" />
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-4 px-4 md:h-full md:flex-col md:items-stretch md:gap-8 md:px-3 md:py-6">
          <span className="text-lg font-semibold tracking-tight md:px-3 md:text-xl">Lyra</span>
          <nav
            aria-label="Principal"
            className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 flex justify-around rounded-full p-1.5 max-md:glass md:static md:flex-col md:justify-start md:gap-1 md:rounded-none md:p-0"
          >
            {NAV.map(({ tab: target, label, icon: Icon }) => (
              <a
                key={target}
                href={`#${target}`}
                aria-current={tab === target ? 'page' : undefined}
                className="flex flex-1 flex-col items-center gap-0.5 rounded-full px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground md:flex-none md:flex-row md:gap-3 md:rounded-xl md:px-3 md:py-2.5 md:text-sm md:hover:bg-muted md:aria-[current=page]:hover:bg-accent"
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-3 md:mt-auto md:ml-0 md:flex-row-reverse md:justify-end md:px-1">
            <span className="truncate text-sm text-muted-foreground">{session.user.name}</span>
            <AccountSheet user={session.user} theme={theme.choice} onThemeChange={theme.choose} signOut={signOut} deleteAccount={deleteAccount} />
          </div>
        </div>
      </header>
      <main className={cn('mx-auto max-w-3xl px-4 py-6', tab === 'hoje' && 'lg:max-w-6xl lg:px-8')}>
        {tab === 'hoje' && <TodayPage />}
        {tab === 'plano' && <PlansPage />}
        {tab === 'peso' && <WeightPage />}
      </main>
    </div>
  )
}

export default App
