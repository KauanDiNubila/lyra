import { useState, type FormEvent, type ReactNode } from 'react'
import { Camera } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { ApiError } from '../http.ts'
import { useIsDesktop } from '../useIsDesktop.ts'
import { useSubmit } from '../useSubmit.ts'
import { BARCODE } from './barcodeScanner.ts'
import { CameraScanner } from './CameraScanner.tsx'
import { lookupBarcode, type Food } from './foodApi.ts'
import { OPEN_FOOD_FACTS_CREDIT } from './sourceCredits.ts'

type Props = {
  onFound: (food: Food) => void
  whenNotFound: ReactNode
}

export function BarcodeLookup({ onFound, whenNotFound }: Props) {
  const [code, setCode] = useState('')
  const [notFoundCode, setNotFoundCode] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const isDesktop = useIsDesktop()
  const { run, isRunning, error } = useSubmit()
  const trimmed = code.trim()

  function lookUp(barcode: string) {
    if (!BARCODE.test(barcode)) return
    setNotFoundCode(null)
    void run(async () => {
      try {
        onFound(await lookupBarcode(barcode))
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) {
          setNotFoundCode(barcode)
          return
        }
        throw cause
      }
    })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    lookUp(trimmed)
  }

  function scanned(barcode: string) {
    setIsScanning(false)
    setCode(barcode)
    lookUp(barcode)
  }

  if (isScanning) return <CameraScanner onCode={scanned} onCancel={() => setIsScanning(false)} />

  return (
    <form onSubmit={submit} aria-label="Buscar por código de barras" className="flex flex-col gap-3">
      {!isDesktop && (
        <Button type="button" variant="outline" size="lg" onClick={() => setIsScanning(true)}>
          <Camera aria-hidden />
          Ler com a câmera
        </Button>
      )}
      <Field>
        <FieldLabel htmlFor="barcode">Código de barras</FieldLabel>
        <Input
          id="barcode"
          inputMode="numeric"
          enterKeyHint="search"
          autoComplete="off"
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
        <FieldDescription>Os números embaixo das barras, de 8 a 14 dígitos.</FieldDescription>
      </Field>
      {error && (
        <div className="flex flex-col gap-2">
          <ErrorAlert title="Não foi possível buscar o produto">{error}</ErrorAlert>
          <Button type="button" variant="outline" onClick={() => lookUp(trimmed)}>
            Tentar de novo
          </Button>
        </div>
      )}
      <Button type="submit" disabled={!BARCODE.test(trimmed) || isRunning}>
        {isRunning && <Spinner aria-hidden />}
        Buscar produto
      </Button>
      {notFoundCode === trimmed && (
        <Empty className="rounded-xl border bg-card">
          <EmptyHeader>
            <EmptyTitle>Produto não encontrado</EmptyTitle>
            <EmptyDescription>O Open Food Facts não tem esse produto, ou não tem os valores nutricionais dele.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{whenNotFound}</EmptyContent>
        </Empty>
      )}
      <p className="text-xs text-muted-foreground">{OPEN_FOOD_FACTS_CREDIT}</p>
    </form>
  )
}
