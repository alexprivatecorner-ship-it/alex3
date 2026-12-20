/**
 * An open overlay (the More sheet on phones, the Compare panel) is a history
 * entry, so the Back button closes it instead of leaving the page. These keep
 * that tidy.
 */

/** True while the overlay's own history entry is the one the visitor is on. */
export const overlayOnTop = (key: string) => (history.state as Record<string, unknown> | null)?.[key] === true

/**
 * Opens an overlay: adds its history entry.
 *
 * A page opened at a #fragment (/#pools, from the hero's Stake button) is the
 * catch. The first step back onto it makes the browser go to that section
 * again and drop focus, so closing an overlay would throw the visitor up the
 * page. Manual scroll restoration while the overlay is open stops that;
 * settleOverlay() turns it back on.
 */
export function pushOverlay(key: string) {
  if (location.hash) history.scrollRestoration = 'manual'
  history.pushState({ [key]: true }, '')
}

/** Back to normal once the overlay's entry is gone (or a reload left it behind). */
export function settleOverlay() {
  // Not during the step back itself: the browser is still deciding about the fragment.
  setTimeout(() => {
    history.scrollRestoration = 'auto'
  }, 0)
}

/** Closes an overlay by going back. Resolves once its entry is gone and the browser has settled. */
export function popOverlay(key: string): Promise<void> {
  if (!overlayOnTop(key)) return Promise.resolve()
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener('popstate', done)
      setTimeout(() => {
        history.scrollRestoration = 'auto'
        resolve()
      }, 0)
    }
    window.addEventListener('popstate', done)
    history.back()
  })
}
