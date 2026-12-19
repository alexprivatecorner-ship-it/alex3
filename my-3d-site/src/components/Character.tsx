import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

export type CharacterLook = {
  shirt: string
  pants: string
  skin: string
  hair: string
  shoes?: string
}

type Props = {
  position: [number, number, number]
  /** Point the character faces (on the ground plane). */
  faceTo?: [number, number]
  look: CharacterLook
  /** reach: one arm up toward the hologram. tablet: holds a glowing tablet. */
  pose: 'reach' | 'tablet'
  /** Offsets the idle animation so characters don't move in sync. */
  phase?: number
}

const ARM_LEN = 0.3

/** An arm that hangs from a shoulder pivot; rotate the group to move it. */
function Arm({ side, color, skin, armRef }: { side: 1 | -1; color: string; skin: string; armRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group ref={armRef} position={[0.2 * side, 0.83, 0]}>
      <mesh position={[0, -ARM_LEN / 2, 0]}>
        <capsuleGeometry args={[0.05, ARM_LEN - 0.1, 6, 12]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      <mesh position={[0, -ARM_LEN - 0.02, 0]}>
        <sphereGeometry args={[0.052, 16, 16]} />
        <meshStandardMaterial color={skin} roughness={0.7} />
      </mesh>
    </group>
  )
}

/**
 * A stylized low-poly person built from primitives. Feet sit at y = 0 and
 * the character faces +z before `faceTo` turns it.
 */
export default function Character({ position, faceTo = [0, 0], look, pose, phase = 0 }: Props) {
  const body = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const tablet = useRef<THREE.MeshStandardMaterial>(null)
  const [hovered, setHovered] = useState(false)

  const rotY = Math.atan2(faceTo[0] - position[0], faceTo[1] - position[2])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime + phase
    const d = (cur: number, to: number) => THREE.MathUtils.damp(cur, to, 8, delta)

    // Breathing bob and a little look-around.
    body.current.position.y = Math.sin(t * 2) * 0.012
    head.current.rotation.y = Math.sin(t * 0.6) * 0.35
    head.current.rotation.x = pose === 'tablet' && !hovered ? 0.35 : -0.15

    if (!armL.current || !armR.current) return

    if (hovered) {
      // Wave: right arm up, swinging side to side.
      armR.current.rotation.x = d(armR.current.rotation.x, -0.3)
      armR.current.rotation.z = d(armR.current.rotation.z, 2.5 + Math.sin(t * 10) * 0.35)
      armL.current.rotation.x = d(armL.current.rotation.x, 0)
      armL.current.rotation.z = d(armL.current.rotation.z, -0.1)
    } else if (pose === 'reach') {
      // Right arm stretched up toward the hologram, touching it now and then.
      armR.current.rotation.x = d(armR.current.rotation.x, -2.1 + Math.sin(t * 1.8) * 0.18)
      armR.current.rotation.z = d(armR.current.rotation.z, 0.15)
      armL.current.rotation.x = d(armL.current.rotation.x, Math.sin(t * 2) * 0.05)
      armL.current.rotation.z = d(armL.current.rotation.z, -0.12)
    } else {
      // Both arms forward holding the tablet, tapping lightly.
      armR.current.rotation.x = d(armR.current.rotation.x, -0.95 + Math.max(0, Math.sin(t * 6)) * 0.08)
      armR.current.rotation.z = d(armR.current.rotation.z, -0.35)
      armL.current.rotation.x = d(armL.current.rotation.x, -0.95)
      armL.current.rotation.z = d(armL.current.rotation.z, 0.35)
    }

    if (tablet.current) tablet.current.emissiveIntensity = 1.2 + Math.sin(t * 3) * 0.3
  })

  return (
    <group
      position={position}
      rotation={[0, rotY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = ''
      }}
    >
      {/* Soft contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.24, 32]} />
        <meshBasicMaterial color="#000" transparent opacity={0.25} depthWrite={false} />
      </mesh>

      <group ref={body}>
        {/* Legs and shoes */}
        {[-1, 1].map((s) => (
          <group key={s} position={[0.08 * s, 0, 0]}>
            <mesh position={[0, 0.25, 0]}>
              <capsuleGeometry args={[0.07, 0.26, 6, 12]} />
              <meshStandardMaterial color={look.pants} roughness={0.7} />
            </mesh>
            <RoundedBox args={[0.12, 0.07, 0.2]} radius={0.03} position={[0, 0.035, 0.03]}>
              <meshStandardMaterial color={look.shoes ?? '#f2f5f4'} roughness={0.5} />
            </RoundedBox>
          </group>
        ))}

        {/* Torso */}
        <mesh position={[0, 0.66, 0]}>
          <capsuleGeometry args={[0.16, 0.24, 8, 16]} />
          <meshStandardMaterial color={look.shirt} roughness={0.55} />
        </mesh>

        {/* Arms */}
        <Arm side={-1} color={look.shirt} skin={look.skin} armRef={armL} />
        <Arm side={1} color={look.shirt} skin={look.skin} armRef={armR} />

        {/* Head */}
        <group ref={head} position={[0, 1.04, 0]}>
          <mesh position={[0, -0.08, 0]}>
            <cylinderGeometry args={[0.045, 0.05, 0.08, 12]} />
            <meshStandardMaterial color={look.skin} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <sphereGeometry args={[0.125, 24, 24]} />
            <meshStandardMaterial color={look.skin} roughness={0.7} />
          </mesh>
          {/* Hair cap, tilted back */}
          <mesh position={[0, 0.06, -0.012]} rotation={[-0.35, 0, 0]}>
            <sphereGeometry args={[0.135, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={look.hair} roughness={0.8} />
          </mesh>
          {/* Eyes */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0.045 * s, 0.04, 0.115]}>
              <sphereGeometry args={[0.014, 8, 8]} />
              <meshBasicMaterial color="#10201e" />
            </mesh>
          ))}
        </group>

        {/* Glowing tablet */}
        {pose === 'tablet' && !hovered && (
          <RoundedBox args={[0.3, 0.2, 0.02]} radius={0.01} position={[0, 0.66, 0.3]} rotation={[-0.9, 0, 0]}>
            <meshStandardMaterial ref={tablet} color="#a6fff0" emissive="#1fc7a8" emissiveIntensity={1.2} />
          </RoundedBox>
        )}
      </group>
    </group>
  )
}
