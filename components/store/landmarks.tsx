"use client"

// Low-poly, procedurally modelled Lille landmarks for the postcard store.
// Every model stands on y = 0 and fits roughly inside a 2.4 × 2.6 × 2.4 box,
// so the same camera framing works for all of them.

import { useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import type { LandmarkModel } from "@/lib/store/products"

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------
const C = {
  brick: "#b5452f",
  brickDark: "#8e3424",
  stone: "#efe4cf",
  stoneShade: "#d8c9ad",
  greyStone: "#9a98a6",
  slate: "#3d4a5c",
  gold: "#d4a017",
  window: "#2a3346",
  glass: "#7fb7d9",
  water: "#4ea8de",
  grass: "#7cb518",
  wood: "#8b5a2b",
  skin: "#f1c27d",
}

// ---------------------------------------------------------------------------
// Primitive helpers
// ---------------------------------------------------------------------------
type Vec3 = [number, number, number]

function Mat({ color, emissive, emissiveIntensity = 0, opacity, metalness = 0, roughness = 0.8 }: {
  color: string
  emissive?: string
  emissiveIntensity?: number
  opacity?: number
  metalness?: number
  roughness?: number
}) {
  return (
    <meshStandardMaterial
      color={color}
      emissive={emissive ?? "#000000"}
      emissiveIntensity={emissiveIntensity}
      flatShading
      metalness={metalness}
      roughness={roughness}
      transparent={opacity !== undefined}
      opacity={opacity ?? 1}
    />
  )
}

function Box({ size, position, color, rotation, ...mat }: {
  size: Vec3
  position: Vec3
  color: string
  rotation?: Vec3
  emissive?: string
  emissiveIntensity?: number
  metalness?: number
  roughness?: number
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={size} />
      <Mat color={color} {...mat} />
    </mesh>
  )
}

function Cyl({ r, rTop, h, position, color, segments = 16, rotation, ...mat }: {
  r: number
  rTop?: number
  h: number
  position: Vec3
  color: string
  segments?: number
  rotation?: Vec3
  emissive?: string
  emissiveIntensity?: number
  metalness?: number
  roughness?: number
  opacity?: number
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <cylinderGeometry args={[rTop ?? r, r, h, segments]} />
      <Mat color={color} {...mat} />
    </mesh>
  )
}

function Cone({ r, h, position, color, segments = 12, ...mat }: {
  r: number
  h: number
  position: Vec3
  color: string
  segments?: number
  metalness?: number
  roughness?: number
}) {
  return (
    <mesh position={position} castShadow>
      <coneGeometry args={[r, h, segments]} />
      <Mat color={color} {...mat} />
    </mesh>
  )
}

function Sphere({ r, position, color, ...mat }: {
  r: number
  position: Vec3
  color: string
  emissive?: string
  emissiveIntensity?: number
  metalness?: number
  roughness?: number
}) {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[r, 14, 10]} />
      <Mat color={color} {...mat} />
    </mesh>
  )
}

/** Gable roof. Base sits at `position.y`; ridge runs along X (or Z). */
function Roof({ w, d, h, position, color = C.slate, ridge = "x" }: {
  w: number
  d: number
  h: number
  position: Vec3
  color?: string
  ridge?: "x" | "z"
}) {
  const geometry = useMemo(() => {
    // triangle across the span, extruded along the ridge
    const span = ridge === "x" ? d : w
    const length = ridge === "x" ? w : d
    const s = new THREE.Shape()
    s.moveTo(-span / 2, 0)
    s.lineTo(span / 2, 0)
    s.lineTo(0, h)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false })
    g.translate(0, 0, -length / 2)
    if (ridge === "x") g.rotateY(Math.PI / 2)
    return g
  }, [w, d, h, ridge])
  return (
    <mesh geometry={geometry} position={position} castShadow>
      <Mat color={color} />
    </mesh>
  )
}

/** Grid of windows on a facade plane facing +Z. */
function WindowGrid({ cols, rows, width, height, origin, color = C.window, w = 0.1, h = 0.16, ...mat }: {
  cols: number
  rows: number
  width: number
  height: number
  origin: Vec3 // centre of the grid
  color?: string
  w?: number
  h?: number
  emissive?: string
  emissiveIntensity?: number
}) {
  const items: ReactNode[] = []
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const x = origin[0] + (cols === 1 ? 0 : -width / 2 + (c * width) / (cols - 1))
      const y = origin[1] + (rows === 1 ? 0 : -height / 2 + (r * height) / (rows - 1))
      items.push(<Box key={`${c}-${r}`} size={[w, h, 0.03]} position={[x, y, origin[2]]} color={color} {...mat} />)
    }
  }
  return <>{items}</>
}

function heartShape(scale = 1) {
  const s = new THREE.Shape()
  const k = scale / 10
  s.moveTo(0, -3 * k)
  s.bezierCurveTo(0, -3 * k, -6 * k, 1 * k, -6 * k, 4 * k)
  s.bezierCurveTo(-6 * k, 7 * k, -3 * k, 8.5 * k, 0, 6 * k)
  s.bezierCurveTo(3 * k, 8.5 * k, 6 * k, 7 * k, 6 * k, 4 * k)
  s.bezierCurveTo(6 * k, 1 * k, 0, -3 * k, 0, -3 * k)
  return s
}

function Heart({ position, size = 0.25, color = "#e84a5f", phase = 0 }: {
  position: Vec3
  size?: number
  color?: string
  phase?: number
}) {
  const ref = useRef<THREE.Mesh>(null)
  const geometry = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(heartShape(size), {
      depth: size * 0.25,
      bevelEnabled: true,
      bevelSize: size * 0.06,
      bevelThickness: size * 0.06,
      bevelSegments: 2,
    })
    g.center()
    return g
  }, [size])
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime + phase
    ref.current.position.y = position[1] + Math.sin(t * 1.6) * 0.12
    ref.current.rotation.y = t * 1.2
    const beat = 1 + Math.max(0, Math.sin(t * 5)) * 0.08
    ref.current.scale.setScalar(beat)
  })
  return (
    <mesh ref={ref} geometry={geometry} position={position} castShadow>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} roughness={0.4} />
    </mesh>
  )
}

/** French tricolour that ripples in the wind. */
function Flag({ position, height = 1.2, scale = 1 }: { position: Vec3; height?: number; scale?: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 2.2) * 0.25
  })
  return (
    <group position={position} scale={scale}>
      <Cyl r={0.015} h={height} position={[0, height / 2, 0]} color="#cfcfcf" metalness={0.6} roughness={0.3} />
      <Sphere r={0.03} position={[0, height, 0]} color={C.gold} metalness={0.7} roughness={0.3} />
      <group ref={ref} position={[0, height - 0.17, 0]} userData={{ dynamic: true }}>
        <Box size={[0.13, 0.28, 0.01]} position={[0.08, 0, 0]} color="#0055a4" />
        <Box size={[0.13, 0.28, 0.01]} position={[0.21, 0, 0]} color="#ffffff" />
        <Box size={[0.13, 0.28, 0.01]} position={[0.34, 0, 0]} color="#ef4135" />
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// 1. La Déesse — column on the Grand'Place
// ---------------------------------------------------------------------------
function Deesse() {
  const spark = useRef<THREE.Mesh>(null)
  const water = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (spark.current) spark.current.scale.setScalar(0.8 + Math.abs(Math.sin(t * 9)) * 0.6)
    if (water.current) (water.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.15 + Math.sin(t * 2) * 0.08
  })
  return (
    <group>
      {/* fountain basin */}
      <Cyl r={1.05} h={0.2} position={[0, 0.1, 0]} color={C.stoneShade} segments={24} />
      <mesh ref={water} position={[0, 0.205, 0]}>
        <cylinderGeometry args={[0.95, 0.95, 0.02, 24]} />
        <meshStandardMaterial color={C.water} emissive={C.water} emissiveIntensity={0.15} roughness={0.15} metalness={0.1} />
      </mesh>
      {/* pedestal */}
      <Box size={[0.55, 0.55, 0.55]} position={[0, 0.48, 0]} color={C.stone} />
      <Box size={[0.65, 0.08, 0.65]} position={[0, 0.78, 0]} color={C.stoneShade} />
      {/* column */}
      <Cyl r={0.13} rTop={0.11} h={1.35} position={[0, 1.48, 0]} color={C.stone} segments={12} />
      <Box size={[0.32, 0.08, 0.32]} position={[0, 2.18, 0]} color={C.stoneShade} />
      {/* the goddess */}
      <group position={[0, 2.22, 0]}>
        <Cone r={0.13} h={0.38} position={[0, 0.19, 0]} color={C.gold} metalness={0.8} roughness={0.25} />
        <Cyl r={0.06} rTop={0.05} h={0.14} position={[0, 0.42, 0]} color={C.gold} metalness={0.8} roughness={0.25} />
        <Sphere r={0.065} position={[0, 0.55, 0]} color={C.gold} metalness={0.8} roughness={0.25} />
        {/* mural crown */}
        <Cyl r={0.06} h={0.05} position={[0, 0.62, 0]} color={C.gold} metalness={0.8} roughness={0.25} segments={8} />
        {/* raised arm with the lit fuse */}
        <Box size={[0.04, 0.24, 0.04]} position={[0.1, 0.56, 0]} rotation={[0, 0, -0.5]} color={C.gold} metalness={0.8} roughness={0.25} />
        <Cyl r={0.01} h={0.16} position={[0.17, 0.72, 0]} color="#5c4033" />
        <mesh ref={spark} position={[0.17, 0.81, 0]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#ffb703" emissive="#ff7b00" emissiveIntensity={2} />
        </mesh>
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// 2. Vieille Bourse
// ---------------------------------------------------------------------------
function VieilleBourse() {
  const dormers = [-0.75, -0.25, 0.25, 0.75]
  return (
    <group>
      {/* arcaded ground floor */}
      <Box size={[2.3, 0.4, 1.0]} position={[0, 0.2, 0]} color={C.stone} />
      {[-0.9, -0.54, -0.18, 0.18, 0.54, 0.9].map((x) => (
        <Box key={x} size={[0.22, 0.28, 0.03]} position={[x, 0.17, 0.5]} color={C.window} />
      ))}
      {/* two upper floors, brick with white stone bands */}
      <Box size={[2.3, 0.7, 0.96]} position={[0, 0.75, 0]} color={C.brick} />
      <Box size={[2.32, 0.05, 0.98]} position={[0, 0.42, 0]} color={C.stone} />
      <Box size={[2.32, 0.05, 0.98]} position={[0, 0.76, 0]} color={C.stone} />
      <Box size={[2.32, 0.06, 0.98]} position={[0, 1.1, 0]} color={C.stone} />
      <WindowGrid cols={8} rows={2} width={1.95} height={0.32} origin={[0, 0.76, 0.49]} color={C.stone} w={0.13} h={0.2} />
      <WindowGrid cols={8} rows={2} width={1.95} height={0.32} origin={[0, 0.76, 0.5]} w={0.08} h={0.15} />
      {/* roof + Flemish dormers */}
      <Roof w={2.3} d={0.96} h={0.42} position={[0, 1.13, 0]} />
      {dormers.map((x) => (
        <group key={x} position={[x, 1.13, 0.3]}>
          <Box size={[0.22, 0.26, 0.12]} position={[0, 0.13, 0]} color={C.brick} />
          <Roof w={0.22} d={0.14} h={0.12} position={[0, 0.26, 0]} ridge="z" color={C.stone} />
          <Box size={[0.08, 0.12, 0.02]} position={[0, 0.13, 0.065]} color={C.window} />
        </group>
      ))}
      {/* central belfry */}
      <group position={[0, 1.5, 0]}>
        <Box size={[0.32, 0.32, 0.32]} position={[0, 0.16, 0]} color={C.stone} />
        <Cyl r={0.12} rTop={0.12} h={0.06} position={[0, 0.2, 0.165]} rotation={[Math.PI / 2, 0, 0]} color="#ffffff" />
        <Cyl r={0.15} h={0.22} position={[0, 0.43, 0]} color={C.stoneShade} segments={8} />
        <mesh position={[0, 0.54, 0]} castShadow>
          <sphereGeometry args={[0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <Mat color={C.slate} />
        </mesh>
        <Cone r={0.03} h={0.25} position={[0, 0.8, 0]} color={C.gold} metalness={0.8} roughness={0.3} />
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// 3. Belfry of the Town Hall (with love hearts)
// ---------------------------------------------------------------------------
function Beffroi() {
  return (
    <group>
      {/* town hall wing */}
      <Box size={[1.8, 0.5, 0.6]} position={[0, 0.25, -0.1]} color={C.brick} />
      <WindowGrid cols={7} rows={1} width={1.5} height={0} origin={[0, 0.28, 0.205]} w={0.1} h={0.2} />
      <Roof w={1.8} d={0.6} h={0.2} position={[0, 0.5, -0.1]} />
      {/* tower shaft — brick with stone pilasters */}
      <Box size={[0.48, 1.6, 0.48]} position={[0, 1.1, 0]} color={C.brick} />
      {[-0.2, 0, 0.2].map((x) => (
        <Box key={x} size={[0.05, 1.6, 0.02]} position={[x, 1.1, 0.25]} color={C.stone} />
      ))}
      <WindowGrid cols={2} rows={3} width={0.2} height={0.9} origin={[0, 1.15, 0.255]} w={0.06} h={0.18} />
      {/* clock stage */}
      <Box size={[0.56, 0.4, 0.56]} position={[0, 2.1, 0]} color={C.stone} />
      <Cyl r={0.13} h={0.02} position={[0, 2.1, 0.285]} rotation={[Math.PI / 2, 0, 0]} color="#ffffff" segments={20} />
      <Box size={[0.015, 0.1, 0.01]} position={[0, 2.13, 0.3]} color="#1b1b1b" />
      <Box size={[0.08, 0.015, 0.01]} position={[0.03, 2.1, 0.3]} color="#1b1b1b" />
      {/* corner turrets */}
      {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sz]) => (
        <group key={`${sx}${sz}`} position={[sx * 0.28, 2.3, sz * 0.28]}>
          <Cyl r={0.05} h={0.2} position={[0, 0.1, 0]} color={C.stone} segments={8} />
          <Cone r={0.06} h={0.16} position={[0, 0.28, 0]} color={C.slate} segments={8} />
        </group>
      ))}
      {/* crown + spire */}
      <Cyl r={0.2} rTop={0.17} h={0.3} position={[0, 2.45, 0]} color={C.stoneShade} segments={8} />
      <mesh position={[0, 2.6, 0]} castShadow>
        <sphereGeometry args={[0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Mat color="#4f7f6f" />
      </mesh>
      <Cone r={0.035} h={0.3} position={[0, 2.9, 0]} color={C.gold} metalness={0.8} roughness={0.3} />
      {/* love is in the air */}
      <Heart position={[-0.75, 1.7, 0.2]} size={0.28} phase={0} />
      <Heart position={[0.7, 2.2, 0.1]} size={0.22} color="#ff8fab" phase={1.3} />
      <Heart position={[0.55, 1.1, 0.5]} size={0.16} color="#ff4d6d" phase={2.4} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// 4. War Memorial, Place Rihour
// ---------------------------------------------------------------------------
function MonumentRihour() {
  return (
    <group>
      {/* steps */}
      <Box size={[2.3, 0.1, 1.2]} position={[0, 0.05, 0]} color={C.stoneShade} />
      <Box size={[2.1, 0.1, 1.0]} position={[0, 0.15, -0.05]} color={C.stone} />
      <Box size={[1.9, 0.1, 0.8]} position={[0, 0.25, -0.1]} color={C.stoneShade} />
      {/* monolith */}
      <Box size={[1.7, 1.5, 0.5]} position={[0, 1.05, -0.2]} color={C.stone} />
      <Box size={[1.85, 0.12, 0.6]} position={[0, 1.86, -0.2]} color={C.stoneShade} />
      <Box size={[1.2, 0.3, 0.42]} position={[0, 2.07, -0.2]} color={C.stone} />
      {/* recessed relief with mourning figures */}
      <Box size={[1.3, 1.0, 0.04]} position={[0, 1.05, 0.04]} color={C.stoneShade} />
      {[-0.45, -0.15, 0.15, 0.45].map((x, i) => (
        <group key={x} position={[x, 0.6, 0.1]}>
          <Cone r={0.12} h={0.55} position={[0, 0.28, 0]} color={C.stone} segments={8} />
          <Sphere r={0.06} position={[0, 0.6, 0]} color={C.stone} />
          {i % 2 === 0 && <Box size={[0.04, 0.3, 0.04]} position={[0.08, 0.5, 0.05]} rotation={[0, 0, -0.4]} color={C.stone} />}
        </group>
      ))}
      {/* inscription band */}
      <Box size={[1.1, 0.06, 0.02]} position={[0, 1.7, 0.06]} color={C.greyStone} />
      {/* wreath */}
      <mesh position={[0, 0.48, 0.25]} rotation={[0, 0, 0]} castShadow>
        <torusGeometry args={[0.18, 0.05, 6, 16]} />
        <Mat color="#2d6a4f" />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2
        return <Sphere key={i} r={0.035} position={[Math.cos(a) * 0.18, 0.48 + Math.sin(a) * 0.18, 0.3]} color="#c1121f" />
      })}
      {/* flags */}
      <Flag position={[-1.0, 0.3, 0.3]} height={1.4} />
      <Flag position={[1.0, 0.3, 0.3]} height={1.4} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// 5. Notre-Dame-de-la-Treille — spooky edition
// ---------------------------------------------------------------------------
function Bat({ radius, height, speed, phase }: { radius: number; height: number; speed: number; phase: number }) {
  const ref = useRef<THREE.Group>(null)
  const left = useRef<THREE.Group>(null)
  const right = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + phase
    if (ref.current) {
      ref.current.position.set(Math.cos(t) * radius, height + Math.sin(t * 2) * 0.15, Math.sin(t) * radius)
      ref.current.rotation.y = -t
    }
    const flap = Math.sin(clock.elapsedTime * 18 + phase) * 0.7
    if (left.current) left.current.rotation.z = flap
    if (right.current) right.current.rotation.z = -flap
  })
  return (
    <group ref={ref} userData={{ dynamic: true }}>
      <Sphere r={0.035} position={[0, 0, 0]} color="#111111" />
      {[left, right].map((wing, i) => (
        <group key={i} ref={wing as RefObject<THREE.Group>}>
          <mesh position={[i === 0 ? -0.08 : 0.08, 0, 0]} rotation={[0, 0, i === 0 ? Math.PI / 2 : -Math.PI / 2]}>
            <coneGeometry args={[0.05, 0.16, 3]} />
            <meshStandardMaterial color="#111111" side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Treille() {
  const glow = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    if (glow.current) {
      const t = clock.elapsedTime
      glow.current.emissiveIntensity = 1.1 + Math.sin(t * 7) * 0.15 + Math.sin(t * 13.3) * 0.1
    }
  })
  const stone = "#8d8a9c"
  return (
    <group>
      {/* cobbled ground */}
      <Cyl r={1.25} h={0.06} position={[0, 0.03, 0]} color="#3a3548" segments={24} />
      {/* nave */}
      <Box size={[0.7, 1.0, 1.7]} position={[0, 0.56, -0.1]} color={stone} />
      <Roof w={0.7} d={1.7} h={0.45} position={[0, 1.06, -0.1]} ridge="z" color="#2b2d42" />
      {/* aisles */}
      <Box size={[0.3, 0.55, 1.5]} position={[-0.48, 0.33, -0.1]} color={stone} />
      <Box size={[0.3, 0.55, 1.5]} position={[0.48, 0.33, -0.1]} color={stone} />
      {/* transept */}
      <Box size={[1.6, 0.85, 0.42]} position={[0, 0.49, -0.35]} color={stone} />
      <Roof w={1.6} d={0.42} h={0.35} position={[0, 0.91, -0.35]} color="#2b2d42" />
      {/* apse */}
      <Cyl r={0.35} h={0.85} position={[0, 0.49, -0.95]} color={stone} segments={8} />
      <Cone r={0.38} h={0.4} position={[0, 1.12, -0.95]} color="#2b2d42" segments={8} />
      {/* west façade with glowing rose window */}
      <Box size={[0.82, 1.35, 0.12]} position={[0, 0.73, 0.78]} color="#a7a3b6" />
      <Roof w={0.82} d={0.12} h={0.4} position={[0, 1.4, 0.78]} color="#a7a3b6" ridge="z" />
      <mesh position={[0, 1.05, 0.85]}>
        <circleGeometry args={[0.2, 16]} />
        <meshStandardMaterial ref={glow} color="#f4a261" emissive="#ff8c42" emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[0, 1.05, 0.851]}>
        <ringGeometry args={[0.17, 0.2, 16]} />
        <meshStandardMaterial color="#3a3548" />
      </mesh>
      {[-0.25, 0, 0.25].map((x) => (
        <group key={x}>
          <Box size={[0.1, x === 0 ? 0.42 : 0.34, 0.02]} position={[x, 0.38, 0.85]} color="#f6bd60" emissive="#ff8c42" emissiveIntensity={0.9} />
          <Cone r={0.05} h={0.08} position={[x, x === 0 ? 0.63 : 0.59, 0.85]} color="#f6bd60" segments={4} />
        </group>
      ))}
      {/* pinnacles */}
      {[-0.43, 0.43].map((x) => (
        <group key={x} position={[x, 1.4, 0.78]}>
          <Box size={[0.1, 0.3, 0.1]} position={[0, 0, 0]} color="#a7a3b6" />
          <Cone r={0.07} h={0.35} position={[0, 0.32, 0]} color="#2b2d42" segments={4} />
        </group>
      ))}
      {/* moon */}
      <mesh position={[0.9, 2.3, -1.2]}>
        <sphereGeometry args={[0.28, 20, 14]} />
        <meshStandardMaterial color="#fff6d5" emissive="#fff1b8" emissiveIntensity={1.2} />
      </mesh>
      <Bat radius={1.0} height={1.8} speed={0.9} phase={0} />
      <Bat radius={0.8} height={2.1} speed={1.1} phase={2} />
      <Bat radius={1.2} height={1.5} speed={0.7} phase={4} />
    </group>
  )
}

// ---------------------------------------------------------------------------
// 6. Tasty Lille — a Ch'ti table
// ---------------------------------------------------------------------------
function Steam({ position }: { position: Vec3 }) {
  const puffs = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    puffs.current?.children.forEach((child, i) => {
      const t = (clock.elapsedTime * 0.5 + i / 3) % 1
      child.position.set(Math.sin(t * 6 + i) * 0.06, t * 0.7, 0)
      child.scale.setScalar(0.5 + t)
      const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial
      m.opacity = 0.55 * (1 - t)
    })
  })
  return (
    <group ref={puffs} position={position} userData={{ dynamic: true }}>
      {[0, 1, 2].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.5} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function TastyTable() {
  return (
    <group>
      {/* table */}
      <Cyl r={0.12} h={0.75} position={[0, 0.375, 0]} color={C.wood} />
      <Cyl r={0.45} h={0.05} position={[0, 0.025, 0]} color={C.wood} />
      <Cyl r={1.15} h={0.08} position={[0, 0.79, 0]} color={C.wood} segments={28} />
      {/* red & white tablecloth */}
      <Cyl r={1.0} h={0.01} position={[0, 0.835, 0]} color="#d62828" segments={28} />
      <Cyl r={0.8} h={0.012} position={[0, 0.837, 0]} color="#fdf0d5" segments={28} />
      {/* cast-iron pot of carbonnade */}
      <group position={[-0.3, 0.84, -0.15]}>
        <Cyl r={0.34} rTop={0.36} h={0.32} position={[0, 0.16, 0]} color="#2b2b2b" metalness={0.4} roughness={0.5} segments={20} />
        <Cyl r={0.32} h={0.02} position={[0, 0.3, 0]} color="#6b2d0f" segments={20} />
        {[[-0.1, 0.05], [0.12, -0.08], [0.05, 0.14], [-0.15, -0.12]].map(([x, z], i) => (
          <Cyl key={i} r={0.04} h={0.03} position={[x, 0.32, z]} color="#f77f00" segments={8} />
        ))}
        <Sphere r={0.04} position={[0.1, 0.32, 0.05]} color="#2d6a4f" />
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.38, 0.25, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.06, 0.018, 6, 12]} />
            <Mat color="#2b2b2b" />
          </mesh>
        ))}
        <Steam position={[0, 0.4, 0]} />
      </group>
      {/* beer */}
      <group position={[0.45, 0.84, -0.25]}>
        <Cyl r={0.11} rTop={0.13} h={0.42} position={[0, 0.21, 0]} color="#f2b134" opacity={0.85} roughness={0.15} segments={16} />
        <Cyl r={0.135} h={0.08} position={[0, 0.46, 0]} color="#fffaf0" segments={16} />
      </group>
      {/* Maroilles */}
      <group position={[0.35, 0.84, 0.35]} rotation={[0, 0.5, 0]}>
        <Box size={[0.3, 0.12, 0.3]} position={[0, 0.06, 0]} color="#d9822b" />
        <Box size={[0.26, 0.122, 0.12]} position={[0.03, 0.061, 0.1]} color="#fff3c4" />
      </group>
      {/* gaufre fourrée */}
      <group position={[-0.25, 0.85, 0.45]} rotation={[0, -0.3, 0]}>
        <Box size={[0.42, 0.05, 0.26]} position={[0, 0.025, 0]} color="#d4a15f" />
        {[-0.14, -0.07, 0, 0.07, 0.14].map((x) => (
          <Box key={x} size={[0.015, 0.052, 0.24]} position={[x, 0.027, 0]} color="#b07d3b" />
        ))}
        {[-0.07, 0, 0.07].map((z) => (
          <Box key={z} size={[0.4, 0.052, 0.015]} position={[0, 0.027, z]} color="#b07d3b" />
        ))}
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// 7. The Giants — Lydéric & Phinaert
// ---------------------------------------------------------------------------
function Giant({ position, robe, cape, helmet, shield, phase }: {
  position: Vec3
  robe: string
  cape: string
  helmet: string
  shield: string
  phase: number
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime * 2.4 + phase
    ref.current.rotation.z = Math.sin(t) * 0.1
    ref.current.rotation.y = Math.sin(t * 0.5) * 0.3
    ref.current.position.y = Math.abs(Math.sin(t)) * 0.06
  })
  return (
    <group position={position}>
      <group ref={ref} userData={{ dynamic: true }}>
        {/* wicker skirt */}
        <Cyl r={0.42} rTop={0.22} h={1.2} position={[0, 0.6, 0]} color={robe} segments={12} />
        <Cyl r={0.43} h={0.06} position={[0, 0.06, 0]} color={C.gold} segments={12} />
        {/* torso & cape */}
        <Cyl r={0.2} rTop={0.24} h={0.5} position={[0, 1.45, 0]} color={cape} segments={10} />
        <Box size={[0.6, 0.12, 0.3]} position={[0, 1.68, 0]} color={cape} />
        {/* arms */}
        <Box size={[0.1, 0.5, 0.1]} position={[-0.3, 1.4, 0]} rotation={[0, 0, 0.25]} color={cape} />
        <Box size={[0.1, 0.5, 0.1]} position={[0.3, 1.4, 0]} rotation={[0, 0, -0.25]} color={cape} />
        {/* head */}
        <Sphere r={0.16} position={[0, 1.9, 0]} color={C.skin} />
        <Box size={[0.2, 0.12, 0.08]} position={[0, 1.8, 0.11]} color="#6f4518" />
        <mesh position={[0, 1.98, 0]} castShadow>
          <sphereGeometry args={[0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <Mat color={helmet} metalness={0.5} roughness={0.35} />
        </mesh>
        <Cone r={0.04} h={0.2} position={[0, 2.25, 0]} color={C.gold} />
        {/* shield */}
        <mesh position={[0, 1.15, 0.32]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.04, 16]} />
          <Mat color={shield} />
        </mesh>
        <Box size={[0.06, 0.3, 0.02]} position={[0, 1.15, 0.35]} color={C.gold} />
        <Box size={[0.3, 0.06, 0.02]} position={[0, 1.15, 0.35]} color={C.gold} />
      </group>
    </group>
  )
}

function Giants() {
  return (
    <group>
      <Cyl r={1.25} h={0.05} position={[0, 0.025, 0]} color="#c9b79c" segments={24} />
      <Giant position={[-0.5, 0.05, 0]} robe="#1d3557" cape="#d62828" helmet="#adb5bd" shield="#f1c40f" phase={0} />
      <Giant position={[0.55, 0.05, -0.1]} robe="#2d6a4f" cape="#6a040f" helmet="#495057" shield="#d62828" phase={1.6} />
      {/* bunting */}
      {[-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((x, i) => (
        <mesh key={x} position={[x, 2.5 - Math.cos(x) * 0.15, -0.6]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.07, 0.16, 3]} />
          <Mat color={["#d62828", "#f1c40f", "#1d3557"][i % 3]} />
        </mesh>
      ))}
    </group>
  )
}

// ---------------------------------------------------------------------------
// 8. Citadelle — Vauban's star fort
// ---------------------------------------------------------------------------
function starShape(points: number, outer: number, inner: number) {
  const s = new THREE.Shape()
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  s.closePath()
  return s
}

function Citadelle() {
  const [moat, ramparts, court] = useMemo(() => {
    const make = (outer: number, inner: number, depth: number) => {
      const g = new THREE.ExtrudeGeometry(starShape(5, outer, inner), {
        depth,
        bevelEnabled: true,
        bevelSize: 0.03,
        bevelThickness: 0.03,
        bevelSegments: 1,
      })
      g.rotateX(-Math.PI / 2)
      return g
    }
    return [make(1.3, 0.95, 0.02), make(1.1, 0.72, 0.28), make(0.7, 0.5, 0.02)]
  }, [])
  const trees = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2
        const r = 1.38 + (i % 3) * 0.05
        return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]
      }),
    [],
  )
  return (
    <group>
      <Cyl r={1.6} h={0.06} position={[0, 0.03, 0]} color={C.grass} segments={32} />
      <mesh geometry={moat} position={[0, 0.06, 0]}>
        <meshStandardMaterial color={C.water} roughness={0.2} />
      </mesh>
      <mesh geometry={ramparts} position={[0, 0.06, 0]} castShadow receiveShadow>
        <Mat color="#c56a4a" />
      </mesh>
      <mesh geometry={court} position={[0, 0.37, 0]} receiveShadow>
        <Mat color="#95d5b2" />
      </mesh>
      {/* barracks around the parade ground */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 5
        return (
          <group key={i} position={[Math.cos(a) * 0.42, 0.37, Math.sin(a) * 0.42]} rotation={[0, -a + Math.PI / 2, 0]}>
            <Box size={[0.32, 0.14, 0.12]} position={[0, 0.07, 0]} color={C.stone} />
            <Roof w={0.32} d={0.12} h={0.08} position={[0, 0.14, 0]} />
          </group>
        )
      })}
      {/* Porte Royale */}
      <group position={[0, 0.34, 0.95]}>
        <Box size={[0.3, 0.26, 0.12]} position={[0, 0.13, 0]} color={C.stone} />
        <Box size={[0.1, 0.14, 0.02]} position={[0, 0.08, 0.065]} color={C.window} />
      </group>
      <Flag position={[0, 0.38, 0]} height={0.7} scale={0.9} />
      {trees.map(([x, z], i) => (
        <group key={i} position={[x, 0.06, z]}>
          <Cyl r={0.02} h={0.1} position={[0, 0.05, 0]} color={C.wood} segments={5} />
          <Cone r={0.09} h={0.26} position={[0, 0.22, 0]} color={i % 2 ? "#2d6a4f" : "#40916c"} segments={6} />
        </group>
      ))}
    </group>
  )
}

// ---------------------------------------------------------------------------
// 9. Porte de Paris
// ---------------------------------------------------------------------------
function PorteDeParis() {
  const spandrel = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.45, 1.7)
    s.lineTo(-0.45, 1.05)
    s.absarc(0, 1.05, 0.45, Math.PI, 0, true)
    s.lineTo(0.45, 1.7)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 16 })
    g.translate(0, 0, -0.3)
    return g
  }, [])
  const stone = "#e9d8b4"
  return (
    <group>
      <Box size={[2.4, 0.08, 1.1]} position={[0, 0.04, 0]} color={C.stoneShade} />
      {/* piers */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.75, 0, 0]}>
          <Box size={[0.6, 1.7, 0.6]} position={[0, 0.93, 0]} color={stone} />
          {[-0.18, 0.18].map((x) => (
            <Cyl key={x} r={0.06} h={1.3} position={[x, 0.8, 0.33]} color="#f5ebd5" segments={10} />
          ))}
          <Box size={[0.2, 0.3, 0.02]} position={[0, 1.15, 0.31]} color={C.stoneShade} />
          {/* trophies */}
          <Sphere r={0.08} position={[0, 1.95, 0.2]} color={C.gold} metalness={0.7} roughness={0.3} />
        </group>
      ))}
      <mesh geometry={spandrel} castShadow>
        <Mat color={stone} />
      </mesh>
      <Box size={[0.12, 0.18, 0.62]} position={[0, 1.52, 0]} color={C.stoneShade} />
      {/* entablature & attic */}
      <Box size={[2.2, 0.16, 0.7]} position={[0, 1.86, 0]} color={C.stoneShade} />
      <Box size={[1.5, 0.35, 0.55]} position={[0, 2.11, 0]} color={stone} />
      <Box size={[1.1, 0.16, 0.02]} position={[0, 2.11, 0.28]} color={C.stoneShade} />
      {/* Victory group on top */}
      <group position={[0, 2.29, 0]}>
        <Cone r={0.14} h={0.36} position={[0, 0.18, 0]} color={C.gold} metalness={0.8} roughness={0.25} />
        <Sphere r={0.07} position={[0, 0.42, 0]} color={C.gold} metalness={0.8} roughness={0.25} />
        <Box size={[0.36, 0.05, 0.02]} position={[0, 0.34, -0.05]} rotation={[0, 0, 0.35]} color={C.gold} metalness={0.8} roughness={0.25} />
        <Box size={[0.36, 0.05, 0.02]} position={[0, 0.34, -0.05]} rotation={[0, 0, -0.35]} color={C.gold} metalness={0.8} roughness={0.25} />
      </group>
    </group>
  )
}

// ---------------------------------------------------------------------------
// 10. Opéra de Lille
// ---------------------------------------------------------------------------
function Opera() {
  const pediment = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.75, 0)
    s.lineTo(0.75, 0)
    s.lineTo(0, 0.38)
    s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false })
    return g
  }, [])
  const facade = "#f3e6c8"
  return (
    <group>
      <Box size={[2.4, 0.08, 1.2]} position={[0, 0.04, 0]} color={C.stoneShade} />
      {/* ground floor with 5 arches */}
      <Box size={[2.2, 0.6, 1.0]} position={[0, 0.38, -0.05]} color={facade} />
      {[-0.7, -0.35, 0, 0.35, 0.7].map((x) => (
        <group key={x}>
          <Box size={[0.2, 0.32, 0.02]} position={[x, 0.3, 0.46]} color={C.window} emissive="#ffb703" emissiveIntensity={0.25} />
          <Cyl r={0.1} h={0.02} position={[x, 0.46, 0.46]} rotation={[Math.PI / 2, 0, 0]} color={C.window} emissive="#ffb703" emissiveIntensity={0.25} segments={12} />
        </group>
      ))}
      {/* piano nobile with colonnade */}
      <Box size={[2.0, 0.75, 0.85]} position={[0, 1.05, -0.12]} color={facade} />
      {[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map((x) => (
        <Cyl key={x} r={0.055} h={0.7} position={[x, 1.03, 0.36]} color="#ffffff" segments={10} />
      ))}
      <WindowGrid cols={5} rows={1} width={1.2} height={0} origin={[0, 1.05, 0.31]} w={0.12} h={0.3} />
      <Box size={[2.1, 0.12, 0.95]} position={[0, 1.46, -0.07]} color={C.stoneShade} />
      {/* pediment with Apollo & the Muses */}
      <mesh geometry={pediment} position={[0, 1.52, 0.2]} castShadow>
        <Mat color={facade} />
      </mesh>
      {[-0.3, -0.12, 0.12, 0.3].map((x) => (
        <Sphere key={x} r={0.04} position={[x, 1.6, 0.34]} color={C.gold} metalness={0.7} roughness={0.3} />
      ))}
      <Cone r={0.07} h={0.2} position={[0, 1.66, 0.34]} color={C.gold} metalness={0.7} roughness={0.3} />
      {/* mansard roof */}
      <Box size={[1.9, 0.3, 0.75]} position={[0, 1.67, -0.25]} color={C.slate} />
      {/* rooftop statues */}
      {[-0.95, 0.95].map((x) => (
        <group key={x} position={[x, 1.52, 0.3]}>
          <Cone r={0.07} h={0.22} position={[0, 0.11, 0]} color={C.gold} metalness={0.7} roughness={0.3} />
          <Sphere r={0.04} position={[0, 0.26, 0]} color={C.gold} metalness={0.7} roughness={0.3} />
        </group>
      ))}
    </group>
  )
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------
export const landmarkComponents: Record<LandmarkModel, () => ReactNode> = {
  deesse: Deesse,
  "vieille-bourse": VieilleBourse,
  beffroi: Beffroi,
  "monument-rihour": MonumentRihour,
  treille: Treille,
  "tasty-table": TastyTable,
  giants: Giants,
  citadelle: Citadelle,
  "porte-de-paris": PorteDeParis,
  opera: Opera,
}

// ---------------------------------------------------------------------------
// Draw-call baker
//
// Each landmark is built from dozens of tiny meshes (every window, pillar and
// roof tile). Drawing each one separately is CPU-heavy, so after mounting we
// merge all the static, opaque pieces into one mesh per material type, with
// colours baked into vertex colours. Animated pieces (subtrees marked
// `userData.dynamic`, emissive/transparent parts) are left untouched.
// ---------------------------------------------------------------------------

function relativeMatrix(obj: THREE.Object3D, root: THREE.Object3D) {
  const m = new THREE.Matrix4()
  for (let o: THREE.Object3D | null = obj; o && o !== root; o = o.parent) {
    o.updateMatrix()
    m.premultiply(o.matrix)
  }
  return m
}

function Baked({ children }: { children: ReactNode }) {
  const root = useRef<THREE.Group>(null)

  useLayoutEffect(() => {
    const group = root.current
    if (!group) return

    const buckets = new Map<string, { metalness: number; roughness: number; geos: THREE.BufferGeometry[] }>()
    const hidden: THREE.Mesh[] = []

    const visit = (node: THREE.Object3D) => {
      if (node.userData.dynamic) return
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh
        const mat = mesh.material as THREE.MeshStandardMaterial
        const bakeable =
          mesh.visible &&
          mat &&
          !Array.isArray(mat) &&
          mat.isMeshStandardMaterial &&
          !mat.transparent &&
          mat.emissiveIntensity === 0 &&
          mat.side === THREE.FrontSide &&
          !mat.map
        if (bakeable) {
          const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
          geo.applyMatrix4(relativeMatrix(mesh, group))
          // keep only the attributes every geometry shares, then add colours
          for (const name of Object.keys(geo.attributes)) {
            if (name !== "position" && name !== "normal") geo.deleteAttribute(name)
          }
          const count = geo.attributes.position.count
          const colors = new Float32Array(count * 3)
          for (let i = 0; i < count; i++) {
            colors[i * 3] = mat.color.r
            colors[i * 3 + 1] = mat.color.g
            colors[i * 3 + 2] = mat.color.b
          }
          geo.setAttribute("color", new THREE.BufferAttribute(colors, 3))
          const key = `${mat.metalness}|${mat.roughness}`
          let bucket = buckets.get(key)
          if (!bucket) buckets.set(key, (bucket = { metalness: mat.metalness, roughness: mat.roughness, geos: [] }))
          bucket.geos.push(geo)
          hidden.push(mesh)
        }
      }
      node.children.forEach(visit)
    }
    group.children.forEach(visit)

    const created: THREE.Mesh[] = []
    const materials: THREE.Material[] = []
    for (const b of buckets.values()) {
      const merged = mergeGeometries(b.geos, false)
      b.geos.forEach((g) => g.dispose())
      if (!merged) continue
      const material = new THREE.MeshStandardMaterial({
        vertexColors: true,
        flatShading: true,
        metalness: b.metalness,
        roughness: b.roughness,
      })
      const mesh = new THREE.Mesh(merged, material)
      mesh.castShadow = true
      mesh.receiveShadow = true
      group.add(mesh)
      created.push(mesh)
      materials.push(material)
    }
    hidden.forEach((m) => (m.visible = false))

    return () => {
      hidden.forEach((m) => (m.visible = true))
      created.forEach((m) => {
        group.remove(m)
        m.geometry.dispose()
      })
      materials.forEach((m) => m.dispose())
    }
  }, [])

  return <group ref={root}>{children}</group>
}

export function Landmark({ model }: { model: LandmarkModel }) {
  const Component = landmarkComponents[model]
  return (
    <Baked>
      <Component />
    </Baked>
  )
}
