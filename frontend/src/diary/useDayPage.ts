import { useLayoutEffect, useRef } from 'react'
import { useHashSubpage, useHashTab } from '../useHashTab.ts'
import { DAY_PAGES, TODAY_HASH, type DayPage } from './dayRoutes.ts'

export function useOpenDayPage(): DayPage | null {
  const tab = useHashTab()
  const subpage = useHashSubpage()
  if (tab !== 'hoje') return null
  return DAY_PAGES.find((page) => page === subpage) ?? null
}

export function useDayPage() {
  const openPage = useOpenDayPage()
  const dayScroll = useRef<number | null>(null)
  const isClosing = useRef(false)

  useLayoutEffect(() => {
    isClosing.current = false
    if (openPage || dayScroll.current === null) return
    document.documentElement.scrollTop = dayScroll.current
    dayScroll.current = null
  }, [openPage])

  function open(page: DayPage) {
    dayScroll.current = document.documentElement.scrollTop
    window.location.hash = `${TODAY_HASH}/${page}`
    window.history.replaceState({ openedFromDay: true }, '')
    document.documentElement.scrollTop = 0
  }

  function close() {
    if (isClosing.current) return
    isClosing.current = true
    if (window.history.state?.openedFromDay) window.history.back()
    else window.location.replace(TODAY_HASH)
  }

  return { openPage, open, close }
}
