import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Float, Sparkles, useGLTF } from '@react-three/drei'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import gsap from 'gsap'
import * as THREE from 'three'
import { scrollState } from '../scroll'

const GOLD = '#f5b13d'
const GOLD_LIGHT = '#ffd27a'
const MODEL = '/models/head.glb'

/**
 * Builds the "digital head" look from the scanned head mesh:
 * points scattered over the surface, joined into a network of short lines.
 */
function useHeadNetwork(geometry: THREE.BufferGeometry, count = 2200, maxLinks = 3, maxDist = 0.15) {
  return useMemo(() => {
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(geometry)).build()
    const pts: THREE.Vector3[] = []
    const p = new THREE.Vector3()
    for (let i = 0; i < count; i++) {
      sampler.sample(p)
      pts.push(p.clone())
    }

    const positions = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    pts.forEach((v, i) => {
      v.toArray(positions, i * 3)
      sizes[i] = i % 13 === 0 ? 3 : 1
    })

    // Join each point to its nearest neighbours.
    const lines: number[] = []
    for (let i = 0; i < count; i++) {
      const near: [number, number][] = []
      for (let j = i + 1; j < count; j++) {
        const d = pts[i].distanceToSquared(pts[j])
        if (d < maxDist * maxDist) near.push([d, j])
      }
      near.sort((a, b) => a[0] - b[0])
      for (const [, j] of near.slice(0, maxLinks)) lines.push(...pts[i].toArray(), ...pts[j].toArray())
    }

    const pointGeo = new THREE.BufferGeometry()
    pointGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const lineGeo = new THREE.BufferGeometry()
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3))
    return { pointGeo, lineGeo, bigPoints: pts.filter((_, i) => sizes[i] > 1) }
  }, [geometry, count, maxLinks, maxDist])
}

function Head() {
  const group = useRef<THREE.Group>(null!)
  const { pointer } = useThree()
  const gltf = useGLTF(MODEL)

  // Take the head mesh, centre it and scale it to a known height.
  const geometry = useMemo(() => {
    let mesh: THREE.Mesh | undefined
    gltf.scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && !mesh) mesh = o as THREE.Mesh
    })
    const g = mesh!.geometry.clone()
    g.computeBoundingBox()
    const box = g.boundingBox!
    const c = box.getCenter(new THREE.Vector3())
    const s = 2.6 / (box.max.y - box.min.y)
    g.translate(-c.x, -c.y, -c.z)
    g.scale(s, s, s)
    g.computeVertexNormals()
    return g
  }, [gltf])

  const { pointGeo, lineGeo, bigPoints } = useHeadNetwork(geometry)
  const dots = useRef<THREE.PointsMaterial>(null!)

  useEffect(() => {
    gsap.fromTo(group.current.scale, { x: 0.7, y: 0.7, z: 0.7 }, { x: 1, y: 1, z: 1, duration: 2, ease: 'power3.out' })
    gsap.fromTo(dots.current, { opacity: 0 }, { opacity: 1, duration: 2.5, ease: 'power2.out' })
  }, [])

  useFrame((state, delta) => {
    // Three-quarter view facing right, following the mouse, turning with scroll.
    const ry = 0.75 + pointer.x * 0.35 + scrollState.progress * 1.2
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, ry, 2.5, delta)
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, -pointer.y * 0.15, 2.5, delta)
    dots.current.size = 0.022 + Math.sin(state.clock.elapsedTime * 2) * 0.004
  })

  return (
    <group ref={group}>
      {/* Dark gold shell gives the head its volume and sheen */}
      <mesh geometry={geometry}>
        <meshStandardMaterial color="#6b4512" metalness={0.8} roughness={0.32} emissive="#4a2a00" emissiveIntensity={0.55} />
      </mesh>
      {/* Network lines just above the surface */}
      <lineSegments geometry={lineGeo} scale={1.008}>
        <lineBasicMaterial color={GOLD_LIGHT} transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
      </lineSegments>
      <points geometry={pointGeo} scale={1.01}>
        <pointsMaterial
          ref={dots}
          color={GOLD_LIGHT}
          size={0.022}
          sizeAttenuation
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
      {/* A few bright nodes */}
      {bigPoints.slice(0, 40).map((p, i) => (
        <mesh key={i} position={p.clone().multiplyScalar(1.012)}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshBasicMaterial color="#fff1c9" />
        </mesh>
      ))}
    </group>
  )
}

/** Gold orb inside a wireframe cage, travelling round an orbit. */
function CagedOrb({ radius, speed, offset, tilt, size }: { radius: [number, number]; speed: number; offset: number; tilt: number; size: number }) {
  const ref = useRef<THREE.Group>(null!)
  const cage = useRef<THREE.Mesh>(null!)
  useFrame((state) => {
    const a = state.clock.elapsedTime * speed + offset
    ref.current.position.set(Math.cos(a) * radius[0], Math.sin(a) * radius[1] * Math.sin(tilt), Math.sin(a) * radius[1] * Math.cos(tilt))
    cage.current.rotation.x += 0.004
    cage.current.rotation.y += 0.006
  })
  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[size, 32, 32]} />
        <meshStandardMaterial color={GOLD} emissive="#e08a00" emissiveIntensity={0.9} metalness={0.4} roughness={0.25} />
      </mesh>
      <mesh ref={cage} scale={size * 1.75}>
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={GOLD_LIGHT} wireframe transparent opacity={0.7} />
      </mesh>
    </group>
  )
}

function OrbitRing({ radius, tilt, spin }: { radius: [number, number]; tilt: [number, number, number]; spin: number }) {
  const ref = useRef<THREE.Group>(null!)
  const curve = useMemo(() => {
    const pts = new THREE.EllipseCurve(0, 0, radius[0], radius[1]).getPoints(160)
    return new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p.x, p.y, 0)))
  }, [radius])
  useFrame((_, delta) => {
    ref.current.rotation.z += delta * spin
  })
  return (
    <group rotation={tilt}>
      <group ref={ref}>
        <lineLoop geometry={curve}>
          <lineBasicMaterial color={GOLD} transparent opacity={0.6} />
        </lineLoop>
      </group>
    </group>
  )
}

export default function HeadScene() {
  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 2, 4]} intensity={3} color="#ffd9a0" />
      <pointLight position={[-3, 1, 2]} intensity={25} color={GOLD} />
      <pointLight position={[2, -2, -3]} intensity={30} color="#ff9d2e" />

      <Float speed={1.2} rotationIntensity={0.1} floatIntensity={0.4}>
        <Head />
      </Float>

      <OrbitRing radius={[2.6, 1.6]} tilt={[1.2, 0.3, 0.4]} spin={0.08} />
      <OrbitRing radius={[2.3, 1.9]} tilt={[1.0, -0.5, -0.3]} spin={-0.06} />
      <CagedOrb radius={[2.4, 1.7]} speed={0.35} offset={2.6} tilt={0.9} size={0.32} />
      <CagedOrb radius={[2.2, 1.8]} speed={-0.28} offset={5.5} tilt={-0.6} size={0.2} />
      <CagedOrb radius={[2.8, 1.5]} speed={0.22} offset={0.6} tilt={0.3} size={0.12} />

      <Sparkles count={70} scale={[6, 5, 4]} size={2} speed={0.3} color={GOLD_LIGHT} />
    </>
  )
}

useGLTF.preload(MODEL)
