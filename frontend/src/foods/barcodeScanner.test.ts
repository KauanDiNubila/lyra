import { ZXING_WASM_VERSION as loadedByBarcodeDetector } from 'barcode-detector/ponyfill'
import { ZXING_WASM_VERSION as servedByTheApp } from 'zxing-wasm/reader'
import { describe, expect, it } from 'vitest'

describe('the code reader dependencies', () => {
  it('serve the same zxing-wasm version that barcode-detector loads', () => {
    expect(servedByTheApp).toBe(loadedByBarcodeDetector)
  })
})
