import { CalendarDays, ClipboardList, Scale, type LucideIcon } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { TodayPage } from './diary/TodayPage.tsx'
import { AccountSheet } from './session/AccountSheet.tsx'
import { LoginPage } from './session/LoginPage.tsx'
import { useSession } from './session/useSession.ts'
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
    <div className="min-h-dvh pb-28 md:pb-0">
      <header className="sticky top-0 z-10">
        <div aria-hidden className="glass absolute inset-0 -z-10 border-x-0 border-t-0" />
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-4 px-4">
          <span className="text-lg font-semibold tracking-tight">Lyra</span>
          <nav
            aria-label="Principal"
            className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 flex justify-around rounded-full p-1.5 max-md:glass md:static md:justify-start md:gap-1 md:p-0"
          >
            {NAV.map(({ tab: target, label, icon: Icon }) => (
              <a
                key={target}
                href={`#${target}`}
                aria-current={tab === target ? 'page' : undefined}
                className="flex flex-1 flex-col items-center gap-0.5 rounded-full px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground md:flex-none md:flex-row md:gap-2 md:py-1.5 md:text-sm"
              >
                <Icon className="size-5 md:size-4" aria-hidden />
                {label}
              </a>
            ))}
          </nav>
          <span className="ml-auto truncate text-sm text-muted-foreground">{session.user.name}</span>
          <AccountSheet user={session.user} signOut={signOut} deleteAccount={deleteAccount} />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">
        {tab === 'hoje' && <TodayPage />}
        {tab === 'plano' && <ComingSoon title="Plano" />}
        {tab === 'peso' && <WeightPage />}
      </main>
    </div>
  )
}

function ComingSoon({ title }: { title: string }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <Empty className="rounded-xl border bg-card">
        <EmptyHeader>
          <EmptyTitle>Em construção</EmptyTitle>
          <EmptyDescription>Esta tela chega nas próximas versões.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}

export default App
