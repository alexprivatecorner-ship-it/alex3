import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import HeadScene from './HeadScene'

/** Hero 3D (gold head). Loaded as its own chunk; paused when off screen. */
export default function HeroCanvas({ active }: { active: boolean }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0.15, 7.2], fov: 38 }}
    >
      <Suspense fallback={null}>
        <HeadScene />
      </Suspense>
    </Canvas>
  )
}
