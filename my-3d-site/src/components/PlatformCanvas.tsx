import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import Scene from './Scene'

/** Isometric platform with characters. Loaded as its own chunk; paused when off screen. */
export default function PlatformCanvas({ active }: { active: boolean }) {
  return (
    <Canvas
      className="!absolute inset-0"
      frameloop={active ? 'always' : 'never'}
      dpr={[1, 1.75]}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [9.5, 7.6, 9.5], fov: 30 }}
      onCreated={({ camera }) => camera.lookAt(0, 0.7, 0)}
    >
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  )
}
