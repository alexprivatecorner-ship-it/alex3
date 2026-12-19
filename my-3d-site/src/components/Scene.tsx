import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Float, RoundedBox, Sparkles } from '@react-three/drei'
import { useControls } from 'leva'
import gsap from 'gsap'
import * as THREE from 'three'
import { scrollState } from '../scroll'
import Character from './Character'

const GRAPHITE = '#2a2a2f'
const GRAPHITE_LIGHT = '#3b3b42'
const BASE = '#1a1a1d'
const GOLD_TILE = '#f5b13d'
const GOLD = '#ffcf5a'
const GLOW = '#ffb347'

/* ------------------------------------------------------------------ */
/* Isometric staking platform                                          */
/* ------------------------------------------------------------------ */

/** Tiles on top of the base slab: [x, z, height, color]. */
const tiles: [number, number, number, string][] = [
  [-1.5, -1.5, 0.25, GRAPHITE],
  [-0.5, -1.5, 0.15, GRAPHITE_LIGHT],
  [0.5, -1.5, 0.35, GRAPHITE],
  [1.5, -1.5, 0.2, GOLD_TILE],
  [-1.5, -0.5, 0.15, GRAPHITE_LIGHT],
  [1.5, -0.5, 0.3, GRAPHITE_LIGHT],
  [-1.5, 0.5, 0.4, GOLD_TILE],
  [1.5, 0.5, 0.15, GRAPHITE],
  [-1.5, 1.5, 0.2, GRAPHITE],
  [-0.5, 1.5, 0.3, GRAPHITE_LIGHT],
  [0.5, 1.5, 0.15, GRAPHITE],
  [1.5, 1.5, 0.25, GRAPHITE_LIGHT],
]

function CoinStack({ position, count }: { position: [number, number, number]; count: number }) {
  return (
    <group position={position}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} position={[(i % 2) * 0.015, 0.06 + i * 0.1, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.085, 40]} />
          <meshStandardMaterial color={GOLD} metalness={0.25} roughness={0.35} emissive="#a86f00" emissiveIntensity={0.35} />
        </mesh>
      ))}
    </group>
  )
}

function Token({ position, color, h = 0.6 }: { position: [number, number, number]; color: string; h?: number }) {
  return (
    <mesh position={[position[0], position[1] + h / 2, position[2]]}>
      <cylinderGeometry args={[0.22, 0.22, h, 40]} />
      <meshStandardMaterial color={color} metalness={0.2} roughness={0.35} />
    </mesh>
  )
}

/** Central pedestal with a hologram of light beams and a spinning coin. */
function Pedestal() {
  const coin = useRef<THREE.Group>(null!)
  const beams = useRef<THREE.Group>(null!)
  const { glow } = useControls('Hologram', { glow: { value: 2.2, min: 0, max: 6, step: 0.1 } })

  const beamData = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2
        return { x: Math.cos(a) * 0.45, z: Math.sin(a) * 0.45, h: 1.2 + ((i * 37) % 10) / 10, c: i % 3 === 0 ? '#fff1c9' : GLOW }
      }),
    [],
  )

  useFrame((state, delta) => {
    coin.current.rotation.y += delta * 1.6
    coin.current.position.y = 2.15 + Math.sin(state.clock.elapsedTime * 1.5) * 0.08
    beams.current.children.forEach((b, i) => {
      const m = (b as THREE.Mesh).material as THREE.MeshBasicMaterial
      m.opacity = 0.35 + Math.sin(state.clock.elapsedTime * 2 + i) * 0.2
    })
  })

  return (
    <group position={[0, 0.25, 0]}>
      {/* Steps */}
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.95, 1.05, 0.2, 64]} />
        <meshStandardMaterial color="#e8e2d4" roughness={0.4} />
      </mesh>
      {/* Drum */}
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.72, 0.72, 0.7, 64]} />
        <meshStandardMaterial color="#1d1d21" metalness={0.3} roughness={0.25} />
      </mesh>
      {/* Glowing top ring */}
      <mesh position={[0, 0.91, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.62, 0.05, 16, 64]} />
        <meshStandardMaterial color={GLOW} emissive={GLOW} emissiveIntensity={glow} />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 0.02, 64]} />
        <meshStandardMaterial color="#fff1c9" emissive={GLOW} emissiveIntensity={glow * 0.6} />
      </mesh>

      {/* Light beams */}
      <group ref={beams} position={[0, 0.95, 0]}>
        {beamData.map((b, i) => (
          <mesh key={i} position={[b.x, b.h / 2, b.z]}>
            <boxGeometry args={[0.035, b.h, 0.035]} />
            <meshBasicMaterial color={b.c} transparent opacity={0.5} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        ))}
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.5, 0.6, 1.8, 48, 1, true]} />
          <meshBasicMaterial
            color={GLOW}
            transparent
            opacity={0.12}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Spinning reward coin */}
      <group ref={coin}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.32, 0.32, 0.06, 48]} />
          <meshStandardMaterial color={GOLD} metalness={0.3} roughness={0.25} emissive="#c48a00" emissiveIntensity={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <torusGeometry args={[0.2, 0.025, 12, 40]} />
          <meshStandardMaterial color="#fff2b8" emissive={GOLD} emissiveIntensity={1.5} />
        </mesh>
        <mesh position={[0, 0, -0.035]}>
          <torusGeometry args={[0.2, 0.025, 12, 40]} />
          <meshStandardMaterial color="#fff2b8" emissive={GOLD} emissiveIntensity={1.5} />
        </mesh>
      </group>
    </group>
  )
}

/** Small tilted panels and orbs floating around the platform. */
function Floaters() {
  return (
    <>
      <Float speed={2} floatIntensity={1.2} rotationIntensity={0.4}>
        <RoundedBox args={[0.7, 0.42, 0.05]} radius={0.04} position={[-2.2, 2.6, -0.6]} rotation={[0, 0.7, 0.2]}>
          <meshStandardMaterial color="#ffd27a" emissive={GLOW} emissiveIntensity={0.5} />
        </RoundedBox>
      </Float>
      <Float speed={2.4} floatIntensity={1.4} rotationIntensity={0.4}>
        <RoundedBox args={[0.6, 0.36, 0.05]} radius={0.04} position={[2.3, 2.3, -1]} rotation={[0, -0.6, -0.15]}>
          <meshStandardMaterial color="#e8e2d4" emissive="#806a40" emissiveIntensity={0.4} />
        </RoundedBox>
      </Float>
      {[
        [-1.6, 3.2, 0.8, GLOW],
        [1.9, 3.3, 0.6, '#ffe2a3'],
        [0.9, 3.6, -1.6, GOLD],
      ].map(([x, y, z, c], i) => (
        <Float key={i} speed={3} floatIntensity={1.6}>
          <mesh position={[x as number, y as number, z as number]}>
            <sphereGeometry args={[0.16, 32, 32]} />
            <meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={0.8} />
          </mesh>
        </Float>
      ))}
    </>
  )
}

function Platform() {
  const group = useRef<THREE.Group>(null!)
  const { pointer } = useThree()

  useEffect(() => {
    gsap.fromTo(group.current.position, { y: -4 }, { y: -0.9, duration: 1.8, ease: 'power3.out', delay: 0.1 })
    gsap.fromTo(group.current.scale, { x: 0.6, y: 0.6, z: 0.6 }, { x: 1, y: 1, z: 1, duration: 1.8, ease: 'back.out(1.6)', delay: 0.1 })
  }, [])

  useFrame((_, delta) => {
    // Gentle idle sway, mouse parallax, and a turn as the page scrolls.
    const target = pointer.x * 0.25 + scrollState.progress * Math.PI * 0.9
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, target, 3, delta)
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, -pointer.y * 0.08, 3, delta)
  })

  return (
    <group ref={group} position={[0, -0.9, 0]}>
      {/* Base slab */}
      <RoundedBox args={[4.6, 0.35, 4.6]} radius={0.08} position={[0, -0.17, 0]}>
        <meshStandardMaterial color={BASE} roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[4.9, 0.12, 4.9]} radius={0.05} position={[0, -0.42, 0]}>
        <meshStandardMaterial color="#111113" roughness={0.6} />
      </RoundedBox>

      {/* Tiles */}
      {tiles.map(([x, z, h, c], i) => (
        <RoundedBox key={i} args={[0.86, h, 0.86]} radius={0.04} position={[x, h / 2, z]}>
          <meshStandardMaterial color={c} roughness={0.35} />
        </RoundedBox>
      ))}

      <Pedestal />

      {/* Coins and tokens on the tiles */}
      <CoinStack position={[-1.5, 0.4, 0.5]} count={6} />
      <CoinStack position={[1.5, 0.15, 1.5 - 0.05]} count={3} />
      <CoinStack position={[0.5, 0.35, -1.5]} count={4} />
      <Token position={[-1.5, 0.2, 1.5]} color="#e8e2d4" h={0.55} />
      <Token position={[1.5, 0.2, -1.5]} color={GLOW} h={0.8} />
      <Token position={[-1.5, 0.25, -1.5]} color="#e8e2d4" h={0.45} />

      {/* People working the platform, as in the reference illustration */}
      <Character
        position={[-0.5, 0.3, 1.5]}
        faceTo={[0, 0]}
        pose="reach"
        look={{ shirt: '#2f6bff', pants: '#1b2238', skin: '#f1c7a5', hair: '#2b1b12' }}
      />
      <Character
        position={[1.5, 0.3, -0.5]}
        faceTo={[0, 0]}
        pose="tablet"
        phase={1.7}
        look={{ shirt: '#e8e2d4', pants: '#3a2a12', skin: '#8d5a3b', hair: '#111111', shoes: '#f5b13d' }}
      />

      <Floaters />
    </group>
  )
}

export default function Scene() {
  return (
    <>
      <hemisphereLight args={['#fff1dc', '#141416', 1.1]} />
      <directionalLight position={[5, 8, 4]} intensity={2.2} />
      <pointLight position={[0, 3, 0]} intensity={14} color={GLOW} />
      <pointLight position={[-4, 2, 3]} intensity={20} color="#ff9d2e" />

      <Platform />
      <Sparkles count={50} scale={[6, 5, 6]} position={[0, 1.5, 0]} size={2.5} speed={0.4} color={GOLD} />
    </>
  )
}
