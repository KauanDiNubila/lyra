import { useLayoutEffect, useRef } from 'react'
import { useHashSubpage, useHashTab } from '../useHashTab.ts'
import { ADD_PAGE, ADD_PAGE_HASH, TODAY_HASH } from './addRoutes.ts'

export function useIsAddPageOpen(): boolean {
  const tab = useHashTab()
  const subpage = useHashSubpage()
  return tab === 'hoje' && subpage === ADD_PAGE
}

export function useAddPage() {
  const isOpen = useIsAddPageOpen()
  const dayScroll = useRef<number | null>(null)

  useLayoutEffect(() => {
    if (isOpen || dayScroll.current === null) return
    document.documentElement.scrollTop = dayScroll.current
    dayScroll.current = null
  }, [isOpen])

  function open() {
    dayScroll.current = document.documentElement.scrollTop
    window.location.hash = ADD_PAGE_HASH
    window.history.replaceState({ openedFromDay: true }, '')
    document.documentElement.scrollTop = 0
  }

  function close() {
    if (window.history.state?.openedFromDay) window.history.back()
    else window.location.replace(TODAY_HASH)
  }

  return { isOpen, open, close }
}
