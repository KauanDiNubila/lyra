import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'
import { installFakeMatchMedia, resetSystemTheme } from './themeTestSupport.ts'

configure({ asyncUtilTimeout: 3000 })

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false
}

installFakeMatchMedia()

afterEach(() => {
  cleanup()
  resetSystemTheme()
})
