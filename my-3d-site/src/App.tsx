import { useEffect } from 'react'
import { Leva } from 'leva'
import Lenis from 'lenis'
import Overlay from './components/Overlay'
import { scrollState } from './scroll'
import { LiveRatesProvider } from './live/rates'

export default function App() {
  // Smooth scrolling; its progress also turns the 3D platform.
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.08, anchors: { offset: -64 } })
    lenis.on('scroll', (l: Lenis) => {
      scrollState.progress = l.progress || 0
    })
    let id = requestAnimationFrame(function raf(time) {
      lenis.raf(time)
      id = requestAnimationFrame(raf)
    })
    return () => {
      cancelAnimationFrame(id)
      lenis.destroy()
    }
  }, [])

  return (
    <>
      {/* Live tweak panel: open the dev server with ?debug to show it. */}
      <Leva collapsed hidden={!(import.meta.env.DEV && location.search.includes('debug'))} />
      <LiveRatesProvider>
        <Overlay />
      </LiveRatesProvider>
    </>
  )
}
