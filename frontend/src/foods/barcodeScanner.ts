export const BARCODE = /^\d{8,14}$/

export const READER_PROBLEM = 'Não foi possível carregar o leitor de código. Digite o código.'

export const CAMERA_CONSTRAINTS: MediaStreamConstraints = {
  video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
  audio: false,
}

export type BarcodeScanner = {
  detect: (video: HTMLVideoElement) => Promise<string | null>
}

export async function createWebScanner(): Promise<BarcodeScanner> {
  const [{ BarcodeDetector, prepareZXingModule }, { default: wasmUrl }] = await Promise.all([
    import('barcode-detector/ponyfill'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ])
  prepareZXingModule({
    overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
  })
  const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'itf'] })

  return {
    async detect(video) {
      const found = await detector.detect(video)
      return found.map((barcode) => barcode.rawValue).find((value) => BARCODE.test(value)) ?? null
    },
  }
}

export function cameraProblem(cause: unknown): string {
  const name = cause instanceof DOMException ? cause.name : null
  if (name === 'NotAllowedError') return 'Sem permissão para usar a câmera. Libere o acesso nas configurações do navegador, ou digite o código.'
  if (name === 'NotFoundError') return 'Nenhuma câmera encontrada neste aparelho. Digite o código.'
  return 'Não foi possível abrir a câmera. Digite o código.'
}

export function canUseCamera(): boolean {
  return typeof navigator.mediaDevices?.getUserMedia === 'function'
}
