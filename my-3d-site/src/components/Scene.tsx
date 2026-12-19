import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Float, MeshDistortMaterial, Sparkles, Stars } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { useControls } from 'leva'
import gsap from 'gsap'
import * as THREE from 'three'
import { scrollState } from '../scroll'

/** Glowing distorted core in the middle of the scene. */
function Core() {
  const group = useRef<THREE.Group>(null!)
  const { color, emissive, distort, speed } = useControls('Core', {
    color: '#6d5cff',
    emissive: '#3b1fff',
    distort: { value: 0.4, min: 0, max: 1, step: 0.01 },
    speed: { value: 2, min: 0, max: 10, step: 0.1 },
  })

  // Intro: scale the core up with an elastic bounce.
  useEffect(() => {
    gsap.fromTo(
      group.current.scale,
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 1, z: 1, duration: 2, ease: 'elastic.out(1, 0.5)', delay: 0.2 },
    )
  }, [])

  useFrame((_, delta) => {
    const p = scrollState.progress
    group.current.rotation.y += delta * 0.15
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, p * Math.PI, 4, delta)
  })

  return (
    <group ref={group}>
      <Float speed={1.5} rotationIntensity={0.4} floatIntensity={0.8}>
        <mesh>
          <icosahedronGeometry args={[1.4, 32]} />
          <MeshDistortMaterial
            color={color}
            emissive={emissive}
            emissiveIntensity={0.25}
            roughness={0.15}
            metalness={0.6}
            distort={distort}
            speed={speed}
          />
        </mesh>
        <mesh scale={1.9}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial color="#8b7cff" wireframe transparent opacity={0.15} />
        </mesh>
      </Float>
    </group>
  )
}

/** Small shapes orbiting the core. */
function Orbiters() {
  const ring = useRef<THREE.Group>(null!)
  const items = [
    { r: 3, a: 0, geo: <torusGeometry args={[0.25, 0.09, 16, 48]} />, c: '#3de0ff' },
    { r: 3.4, a: 2.1, geo: <octahedronGeometry args={[0.3]} />, c: '#ff6bd5' },
    { r: 2.7, a: 4.2, geo: <boxGeometry args={[0.35, 0.35, 0.35]} />, c: '#ffd36b' },
  ]

  useFrame((_, delta) => {
    ring.current.rotation.y += delta * 0.3
    ring.current.rotation.z = Math.sin(performance.now() / 4000) * 0.3
  })

  return (
    <group ref={ring}>
      {items.map((it, i) => (
        <Float key={i} speed={3} floatIntensity={1.5}>
          <mesh position={[Math.cos(it.a) * it.r, 0, Math.sin(it.a) * it.r]}>
            {it.geo}
            <meshStandardMaterial color={it.c} emissive={it.c} emissiveIntensity={1.2} />
          </mesh>
        </Float>
      ))}
    </group>
  )
}

/**
 * Moves the camera with scroll progress. Shifting where the camera looks
 * slides the core sideways on screen, so it sits beside each section's text:
 * right of the hero, left of the features, below the closing text.
 */
function CameraRig() {
  const { camera, pointer, size } = useThree()
  const pos = useMemo(() => new THREE.Vector3(0, 0, 7), [])
  const look = useMemo(() => new THREE.Vector3(-2.4, 0, 0), [])

  useFrame((_, delta) => {
    const p = scrollState.progress
    // Narrow (phone) screens: smaller side offset and a farther camera.
    const wide = THREE.MathUtils.clamp(size.width / size.height / 1.2, 0.5, 1)
    const lookX = wide * (p < 0.5 ? THREE.MathUtils.lerp(-2.4, 2.4, p * 2) : THREE.MathUtils.lerp(2.4, 0, (p - 0.5) * 2))
    const tx = Math.sin(p * Math.PI) * 1.5 + pointer.x * 0.4
    // In the last third, look up so the core sits below the closing text.
    const lookY = THREE.MathUtils.smoothstep(p, 0.6, 1) * 2.6
    const ty = -p * 0.5 + pointer.y * 0.3
    const tz = THREE.MathUtils.lerp(7, 10, p) + (1 - wide) * 6

    pos.set(
      THREE.MathUtils.damp(pos.x, tx, 3, delta),
      THREE.MathUtils.damp(pos.y, ty, 3, delta),
      THREE.MathUtils.damp(pos.z, tz, 3, delta),
    )
    look.x = THREE.MathUtils.damp(look.x, lookX, 3, delta)
    look.y = THREE.MathUtils.damp(look.y, lookY, 3, delta)
    camera.position.copy(pos)
    camera.lookAt(look)
  })

  return null
}

export default function Scene() {
  const { bloom } = useControls('Effects', {
    bloom: { value: 1.1, min: 0, max: 3, step: 0.05 },
  })

  return (
    <>
      <color attach="background" args={['#07060d']} />
      <fog attach="fog" args={['#07060d', 8, 22]} />

      <ambientLight intensity={0.3} />
      <pointLight position={[5, 5, 5]} intensity={60} color="#8b7cff" />
      <pointLight position={[-5, -3, 2]} intensity={40} color="#3de0ff" />

      <Core />
      <Orbiters />
      <Stars radius={60} depth={40} count={2500} factor={3} fade speed={0.6} />
      <Sparkles count={80} scale={8} size={2} speed={0.4} color="#b9b0ff" />

      <CameraRig />

      <EffectComposer>
        <Bloom intensity={bloom} luminanceThreshold={0.2} luminanceSmoothing={0.9} mipmapBlur />
        <Vignette offset={0.3} darkness={0.7} />
      </EffectComposer>
    </>
  )
}
