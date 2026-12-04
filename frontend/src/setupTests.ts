import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'
import { installFakeMatchMedia, resetMediaQueries } from './mediaQueryTestSupport.ts'
import { forgetOfflineData } from './offline/pendingWrites.ts'
import { clearResourceCache } from './useAsyncResource.ts'

configure({ asyncUtilTimeout: 3000 })

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false
}

Element.prototype.scrollIntoView ??= function () {}

installFakeMatchMedia()

afterEach(() => {
  cleanup()
  resetMediaQueries()
  clearResourceCache()
  void forgetOfflineData()
})
