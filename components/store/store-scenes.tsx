"use client"

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react"
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber"
import { PerspectiveCamera } from "@react-three/drei"
import * as THREE from "three"
import { postcards, type LandmarkModel } from "@/lib/store/products"
import { Landmark } from "./landmarks"
import { postcardFront } from "./postcard-texture"
import { ShadowDisc, usePrefersReducedMotion } from "./scene-kit"

// ---------------------------------------------------------------------------
// Hero: Lille began as an island ("l'île") in the marshes — so here it is,
// a floating island with its landmarks. Click one to open its postcard.
// ---------------------------------------------------------------------------

const ISLAND_SPOTS: { id: string; model: LandmarkModel; pos: [number, number]; rot: number; scale: number }[] = [
  { id: "beffroi", model: "beffroi", pos: [0.55, -1.55], rot: 0, scale: 0.42 },
  { id: "la-deesse", model: "deesse", pos: [-0.2, 0.1], rot: 0, scale: 0.38 },
  { id: "vieille-bourse", model: "vieille-bourse", pos: [-1.15, 1.25], rot: 0, scale: 0.36 },
  { id: "opera", model: "opera", pos: [1.3, 0.4], rot: 0, scale: 0.36 },
  { id: "notre-dame-de-la-treille", model: "treille", pos: [-1.35, -1.3], rot: 0, scale: 0.36 },
  { id: "citadelle", model: "citadelle", pos: [-1.95, 0.4], rot: 0, scale: 0.4 },
  { id: "porte-de-paris", model: "porte-de-paris", pos: [2.1, -1.35], rot: 0, scale: 0.36 },
  { id: "giants", model: "giants", pos: [1.05, 1.75], rot: 0, scale: 0.3 },
  { id: "monument-rihour", model: "monument-rihour", pos: [2.5, 1.0], rot: 0, scale: 0.3 },
  { id: "tasty-lille", model: "tasty-table", pos: [-0.05, 1.85], rot: 0, scale: 0.28 },
]

function islandGeometry() {
  const s = new THREE.Shape()
  const n = 48
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const r = 2.9 + Math.sin(a * 3) * 0.22 + Math.cos(a * 5 + 1) * 0.12
    const x = Math.cos(a) * r * 1.08
    const y = Math.sin(a) * r * 0.86
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 2 })
  g.rotateX(-Math.PI / 2)
  g.translate(0, -0.5, 0)
  return g
}

// Tiny external store for the hovered landmark, so hovering only re-renders
// the hint label — not the whole page with its dozen 3D views.
let hoveredSpotId: string | null = null
let leaveTimer: ReturnType<typeof setTimeout> | undefined
const hoverListeners = new Set<() => void>()
const islandHover = {
  get: () => hoveredSpotId,
  set(id: string | null) {
    if (id === hoveredSpotId) return
    hoveredSpotId = id
    hoverListeners.forEach((l) => l())
  },
  /** Hover-out is delayed a moment so a cursor skimming an edge can't flicker. */
  leave(id: string) {
    clearTimeout(leaveTimer)
    leaveTimer = setTimeout(() => {
      if (hoveredSpotId === id) islandHover.set(null)
    }, 90)
  },
  enter(id: string) {
    clearTimeout(leaveTimer)
    islandHover.set(id)
  },
  subscribe(listener: () => void) {
    hoverListeners.add(listener)
    return () => hoverListeners.delete(listener)
  },
}

export function useIslandHover() {
  return useSyncExternalStore(islandHover.subscribe, islandHover.get, () => null)
}

const LANDMARK_SCALE = 1.65 // size of the buildings relative to the island
const ISLAND_SCALE = 1.55 // bigger island + wider spacing so landmarks and hit areas don't crowd each other

function IslandSpot({ spot, onSelect }: { spot: (typeof ISLAND_SPOTS)[number]; onSelect: (id: string) => void }) {
  const lift = useRef<THREE.Group>(null)
  const ring = useRef<THREE.Mesh>(null)

  useFrame((_, delta) => {
    const g = lift.current
    if (!g) return
    const active = islandHover.get() === spot.id
    const dt = Math.min(delta, 0.1)
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, active ? 1.15 : 1, 10, dt))
    g.position.y = THREE.MathUtils.damp(g.position.y, active ? 0.6 : 0, 10, dt)
    if (ring.current) {
      const m = ring.current.material as THREE.MeshBasicMaterial
      m.opacity = THREE.MathUtils.damp(m.opacity, active ? 1 : 0, 12, dt)
    }
  })

  return (
    <group
      position={[spot.pos[0] * ISLAND_SCALE, 0.12, spot.pos[1] * ISLAND_SCALE]}
      rotation={[0, spot.rot, 0]}
      scale={spot.scale * LANDMARK_SCALE}
    >
      {/* Only the landmark animates. The hit area below never moves or scales,
          so hovering can't change what is under the cursor (no flicker loop). */}
      <group ref={lift}>
        <Landmark model={spot.model} />
      </group>
      <ShadowDisc radius={1.7} opacity={0.4} y={0.005} />
      {/* Always "visible" (opacity 0 when idle): a hidden object's shader isn't compiled
          until first drawn, which caused a ~100ms hitch on the very first hover. */}
      <mesh ref={ring} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.95, 2.1, 48]} />
        <meshBasicMaterial color="#ff4f00" transparent opacity={0} />
      </mesh>
      <mesh
        position={[0, 1.2, 0]}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          islandHover.enter(spot.id)
          document.body.style.cursor = "pointer"
        }}
        onPointerOut={() => {
          islandHover.leave(spot.id)
          document.body.style.cursor = ""
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation()
          document.body.style.cursor = ""
          onSelect(spot.id)
        }}
      >
        <cylinderGeometry args={[1.15, 1.15, 2.6, 10]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  )
}

/**
 * Camera that backs away on narrow views so a scene framed for a wide box
 * (desktop) is never cropped on a phone. `baseAspect` is the width/height the
 * framing was designed for; below it the camera moves back proportionally.
 */
export function FitCamera({
  position,
  lookAt,
  fov,
  baseAspect,
}: {
  position: [number, number, number]
  lookAt: [number, number, number]
  fov: number
  baseAspect: number
}) {
  const size = useThree((s) => s.size)
  const k = Math.max(1, baseAspect / (size.width / Math.max(size.height, 1)))
  const pos: [number, number, number] = [position[0], lookAt[1] + (position[1] - lookAt[1]) * k, position[2] * k]
  return <PerspectiveCamera makeDefault position={pos} fov={fov} onUpdate={(c) => c.lookAt(...lookAt)} />
}

export function LilleIsland({ onSelect }: { onSelect: (id: string) => void }) {
  const root = useRef<THREE.Group>(null)
  const reduced = usePrefersReducedMotion()
  const geometry = useMemo(islandGeometry, [])

  useEffect(() => () => islandHover.set(null), [])

  useFrame((state) => {
    // fixed, front-facing island: only a very gentle float
    if (root.current) root.current.position.y = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.6) * 0.06
  })

  return (
    <group ref={root}>
      <group scale={[ISLAND_SCALE, 1, ISLAND_SCALE]}>
      {/* water around the island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.42, 0]}>
        <circleGeometry args={[3.55, 64]} />
        <meshStandardMaterial color="#4ea8de" transparent opacity={0.55} roughness={0.15} />
      </mesh>
      {/* island body */}
      <mesh geometry={geometry}>
        <meshStandardMaterial color="#8c6b4f" flatShading roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.115, 0]} scale={[1.08, 0.86, 1]}>
        <circleGeometry args={[2.85, 48]} />
        <meshStandardMaterial color="#9ccc65" flatShading roughness={1} />
      </mesh>
      {/* cobbled squares */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
        <circleGeometry args={[1.2, 32]} />
        <meshStandardMaterial color="#d8c9ad" roughness={1} />
      </mesh>
      {/* the Deûle canal */}
      <mesh rotation={[-Math.PI / 2, 0, 0.5]} position={[-1.9, 0.125, -0.9]}>
        <planeGeometry args={[0.25, 2.6]} />
        <meshStandardMaterial color="#4ea8de" roughness={0.2} />
      </mesh>
      </group>

      {ISLAND_SPOTS.map((spot) => (
        <IslandSpot key={spot.id} spot={spot} onSelect={onSelect} />
      ))}
    </group>
  )
}

// ---------------------------------------------------------------------------
// Booklet of 10 — a stack of real postcards that fans out like a hand.
// ---------------------------------------------------------------------------

export function BookletStack({ lang, spread }: { lang: "en" | "fr"; spread: boolean }) {
  const cards = useRef<(THREE.Group | null)[]>([])
  const root = useRef<THREE.Group>(null)
  const reduced = usePrefersReducedMotion()
  const textures = useMemo(() => postcards.map((p) => postcardFront(p, lang, 512)), [lang])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const n = postcards.length
    cards.current.forEach((g, i) => {
      if (!g) return
      const k = i - (n - 1) / 2
      const targetRotZ = spread ? -k * 0.11 : (i % 3) * 0.015 - 0.015
      const targetX = spread ? k * 0.28 : 0
      const targetY = spread ? -Math.abs(k) * 0.05 + i * 0.012 : i * 0.035
      const front = n - 1 - i // N°01 sits on top of the stack
      const targetZ = spread ? front * 0.02 : front * 0.004
      g.rotation.z = THREE.MathUtils.damp(g.rotation.z, targetRotZ, 6, dt)
      g.position.x = THREE.MathUtils.damp(g.position.x, targetX, 6, dt)
      g.position.y = THREE.MathUtils.damp(g.position.y, targetY, 6, dt)
      g.position.z = THREE.MathUtils.damp(g.position.z, targetZ, 6, dt)
    })
    if (root.current && !reduced) {
      root.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.12
      root.current.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.05
    }
  })

  return (
    <group ref={root} rotation={[-0.25, 0, 0]}>
      {postcards.map((p, i) => (
        <group key={p.id} ref={(el) => { cards.current[i] = el }} position={[0, i * 0.035, 0]}>
          {/* pivot near the bottom so the fan opens like a hand of cards */}
          <group position={[0, 0.9, 0]}>
            <mesh position={[0, 0, -0.006]}>
              <boxGeometry args={[2.7, 1.8, 0.01]} />
              <meshStandardMaterial color="#efe6d6" />
            </mesh>
            <mesh>
              <planeGeometry args={[2.7, 1.8]} />
              <meshStandardMaterial map={textures[i]} roughness={0.85} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}
