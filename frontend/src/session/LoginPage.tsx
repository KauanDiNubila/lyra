import { useEffect, useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { GoogleIcon } from './GoogleIcon.tsx'

function hasFailed(): boolean {
  return new URLSearchParams(window.location.search).get('login') === 'failed'
}

export function LoginPage() {
  const [failed] = useState(hasFailed)

  useEffect(() => {
    if (hasFailed()) window.history.replaceState(null, '', window.location.pathname)
  }, [])

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-8">
      <Card className="w-full max-w-sm animate-in gap-8 rounded-3xl text-center duration-500 fade-in slide-in-from-bottom-3 [--card-spacing:--spacing(8)] motion-reduce:animate-none">
        <CardHeader className="justify-items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Bem-vindo</h1>
          <CardDescription className="text-balance">Entre com sua conta Google para continuar.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {failed && (
            <Alert variant="destructive" className="text-left">
              <AlertTitle>Não foi possível entrar</AlertTitle>
              <AlertDescription>Algo deu errado no login com o Google. Tente de novo.</AlertDescription>
            </Alert>
          )}
          <Button asChild variant="outline" size="lg" className="h-12 w-full gap-3 rounded-full text-base">
            <a href="/oauth2/authorization/google">
              <GoogleIcon aria-hidden className="size-5" />
              Continuar com Google
            </a>
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}
