import type Lenis from 'lenis'

// Shared scroll progress (0 → 1), written by Lenis and read inside the
// 3D render loop. A plain mutable object avoids React re-renders every frame.
export const scrollState = { progress: 0 }

/**
 * The page's Lenis instance (set in App), for scrolling from code, and until
 * when scrolling is the site's own doing rather than the visitor's (the
 * bottom bar hides only when the visitor scrolls down).
 */
export const scroller: { lenis: Lenis | null; ownUntil: number } = { lenis: null, ownUntil: 0 }

/** Marks the next `ms` of scrolling as the site's own (only ever extends the window). */
export function ownScroll(ms = 1500) {
  scroller.ownUntil = Math.max(scroller.ownUntil, Date.now() + ms)
}

/** Smoothly scrolls to a home-page section, below the fixed top bar. False if it isn't on this page. */
export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return false
  ownScroll()
  if (scroller.lenis) scroller.lenis.scrollTo(el, { offset: -64 })
  else el.scrollIntoView({ behavior: 'smooth' })
  return true
}

/**
 * "Search coins": focus the pool search box and bring the pools into view.
 * Focusing has to happen inside the tap itself, or phones won't open the
 * keyboard. Returns false when the box isn't on this page.
 */
export function focusPoolSearch() {
  const input = document.getElementById('pool-search') as HTMLInputElement | null
  if (!input) return false
  input.focus({ preventScroll: true })
  scrollToId('pools')
  return true
}
