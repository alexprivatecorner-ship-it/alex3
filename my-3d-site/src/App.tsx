import { Suspense, lazy, useEffect, useRef } from 'react'
import Lenis from 'lenis'
import Overlay from './components/Overlay'
import { Footer, Nav } from './components/Chrome'
import { scrollState } from './scroll'
import { LiveRatesProvider } from './live/rates'
import { usePage, useSearch } from './router'
import { AuthProvider } from './auth/AuthProvider'

// Pages other than home are separate files, loaded only when opened.
const News = lazy(() => import('./pages/News'))
const About = lazy(() => import('./pages/About'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const Account = lazy(() => import('./pages/Account'))
const Stake = lazy(() => import('./pages/Stake'))

export default function App() {
  const page = usePage()
  const search = useSearch()
  const lenisRef = useRef<Lenis | null>(null)

  // Smooth scrolling; its progress also turns the 3D platform.
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.08, anchors: { offset: -64 } })
    lenisRef.current = lenis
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

  // New page: start at the top.
  const first = useRef(true)
  useEffect(() => {
    if (page === 'home') document.title = 'Stakra — Stake the future'
    if (first.current) {
      first.current = false
      return
    }
    lenisRef.current?.scrollTo(0, { immediate: true, force: true })
    window.scrollTo(0, 0)
  }, [page])

  return (
    <AuthProvider>
      <LiveRatesProvider>
        <Nav page={page} />
        <Suspense fallback={<div className="min-h-screen" />}>
          {page === 'news' ? (
            <News />
          ) : page === 'about' ? (
            <About />
          ) : page === 'login' || page === 'signup' ? (
            <AuthPage key={page} mode={page} />
          ) : page === 'account' ? (
            <Account />
          ) : page === 'stake' ? (
            <Stake key={search} />
          ) : (
            <Overlay />
          )}
        </Suspense>
        <Footer />
      </LiveRatesProvider>
    </AuthProvider>
  )
}
