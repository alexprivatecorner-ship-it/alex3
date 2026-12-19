import { Suspense, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import { Leva } from 'leva'
import Lenis from 'lenis'
import Scene from './components/Scene'
import Overlay from './components/Overlay'
import { scrollState } from './scroll'

export default function App() {
  // Smooth scrolling; its progress feeds the 3D camera.
  useEffect(() => {
    const lenis = new Lenis({ lerp: 0.08, anchors: true })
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
      {/* Live tweak panel: shown in dev, hidden in production builds. */}
      <Leva collapsed hidden={!import.meta.env.DEV} />

      <div className="fixed inset-0 z-0">
        <Canvas camera={{ position: [0, 0, 7], fov: 45 }} dpr={[1, 2]}>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
      </div>

      <Overlay />
    </>
  )
}
