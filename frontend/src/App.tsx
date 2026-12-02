import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { TodayPage } from './diary/TodayPage.tsx'
import { BottomNav, Sidebar } from './Navigation.tsx'
import { PlansPage } from './plans/PlansPage.tsx'
import { LoginPage } from './session/LoginPage.tsx'
import { ProfilePage } from './session/ProfilePage.tsx'
import { useSession } from './session/useSession.ts'
import { useTheme } from './theme.ts'
import { useIsDesktop } from './useIsDesktop.ts'
import { useHashTab, useTabDirection, type TabDirection } from './useHashTab.ts'
import { WeightPage } from './weight/WeightPage.tsx'

const ENTER: Record<NonNullable<TabDirection>, string> = {
  next: 'animate-in fade-in slide-in-from-right-4 duration-300 motion-reduce:animate-none',
  previous: 'animate-in fade-in slide-in-from-left-4 duration-300 motion-reduce:animate-none',
}

function App() {
  const { session, retry, refreshUser, signOut, deleteAccount } = useSession()
  const tab = useHashTab()
  const direction = useTabDirection(tab)
  const theme = useTheme()
  const isDesktop = useIsDesktop()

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
      {isDesktop ? (
        <Sidebar
          tab={tab}
          user={session.user}
          theme={theme.choice}
          onThemeChange={theme.choose}
          signOut={signOut}
          deleteAccount={deleteAccount}
        />
      ) : (
        <BottomNav tab={tab} />
      )}
      <main className="px-4 py-6 lg:px-8">
        <div key={tab} className={direction ? ENTER[direction] : undefined}>
          {tab === 'hoje' && <TodayPage />}
          {tab === 'plano' && <PlansPage />}
          {tab === 'peso' && <WeightPage />}
          {tab === 'perfil' && (
            <ProfilePage
              user={session.user}
              theme={theme.choice}
              onThemeChange={theme.choose}
              refreshUser={refreshUser}
              signOut={signOut}
              deleteAccount={deleteAccount}
            />
          )}
        </div>
      </main>
    </div>
  )
}

export default App
