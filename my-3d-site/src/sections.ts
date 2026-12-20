import { useEffect, useState } from 'react'
import type { Page } from './router'
import { focusPoolSearch } from './scroll'

/** Sections on the home page, in menu order. */
export const sections = ['Home', 'Pools', 'Leaderboard', 'Calculator']

/** On the home page, the section in the middle of the screen (Home, Pools, Leaderboard or Calculator). */
export function useActiveSection(page: Page) {
  const [active, setActive] = useState('Home')
  useEffect(() => {
    if (page !== 'home') return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(sections.find((l) => l.toLowerCase() === e.target.id) ?? 'Home')
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    sections.forEach((l) => {
      const el = document.getElementById(l.toLowerCase())
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [page])
  return active
}

/** "Search coins": on the home page, focus the pool search; elsewhere, open the home page at the pools. */
export function openCoinSearch({ replace = false } = {}) {
  if (focusPoolSearch()) return
  if (replace) location.replace('/#pools')
  else location.assign('/#pools')
}
