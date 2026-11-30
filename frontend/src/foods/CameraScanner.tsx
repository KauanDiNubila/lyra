import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cameraProblem, canUseCamera, createWebScanner, type BarcodeScanner } from './barcodeScanner.ts'

const SCAN_INTERVAL_MS = 250

type Props = {
  onCode: (code: string) => void
  onCancel: () => void
}

export function CameraScanner({ onCode, onCancel }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const [isReady, setIsReady] = useState(false)
  const [problem, setProblem] = useState<string | null>(() =>
    canUseCamera() ? null : 'Este navegador não abre a câmera. Digite o código.',
  )
  const found = useEffectEvent(onCode)

  useEffect(() => {
    if (!canUseCamera()) return
    let isStopped = false
    let isDetecting = false
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setInterval> | undefined

    function stop() {
      isStopped = true
      clearInterval(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }

    function fail(cause: unknown) {
      if (isStopped) return
      stop()
      setProblem(cameraProblem(cause))
    }

    async function scan(scanner: BarcodeScanner) {
      if (isDetecting || isStopped || !video.current) return
      isDetecting = true
      try {
        const code = await scanner.detect(video.current)
        if (code && !isStopped) {
          stop()
          found(code)
        }
      } catch (cause) {
        fail(cause)
      } finally {
        isDetecting = false
      }
    }

    async function start() {
      try {
        const [media, scanner] = await Promise.all([
          navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }),
          createWebScanner(),
        ])
        stream = media
        if (isStopped || !video.current) return stop()
        video.current.srcObject = media
        await video.current.play()
        setIsReady(true)
        timer = setInterval(() => void scan(scanner), SCAN_INTERVAL_MS)
      } catch (cause) {
        fail(cause)
      }
    }

    void start()
    return stop
  }, [])

  return (
    <div className="flex flex-col gap-3">
      {problem ? (
        <Alert>
          <AlertDescription>{problem}</AlertDescription>
        </Alert>
      ) : (
        <div className="relative overflow-hidden rounded-xl bg-foreground">
          <video ref={video} muted playsInline aria-label="Imagem da câmera" className="aspect-4/3 w-full object-cover" />
          <div aria-hidden className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-lg border-2 border-accent" />
          {!isReady && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Spinner className="size-6 text-background" aria-label="Abrindo a câmera" />
            </div>
          )}
        </div>
      )}
      {!problem && <p className="text-sm text-muted-foreground">Aponte para o código de barras da embalagem.</p>}
      <Button type="button" variant="outline" onClick={onCancel}>
        Digitar o código
      </Button>
    </div>
  )
}
