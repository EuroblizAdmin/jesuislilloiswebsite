"use client"

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReduced(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])
  return reduced
}

/** Soft key + fill + rim lighting shared by every view. */
export function StageLights({ night = false }: { night?: boolean }) {
  return (
    <>
      <hemisphereLight args={[night ? "#8e7dbe" : "#fff7e6", night ? "#1b1530" : "#b7c4d6", night ? 0.7 : 1.1]} />
      <directionalLight position={[3, 5, 4]} intensity={night ? 0.8 : 1.6} color={night ? "#c8b6ff" : "#fff1d6"} />
      <directionalLight position={[-4, 2, -3]} intensity={0.5} color={night ? "#ff9f6e" : "#a5c8ff"} />
    </>
  )
}

let shadowTexture: THREE.Texture | null = null
function getShadowTexture() {
  if (shadowTexture) return shadowTexture
  const size = 128
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const ctx = canvas.getContext("2d")!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, "rgba(0,0,0,0.45)")
  g.addColorStop(0.6, "rgba(0,0,0,0.15)")
  g.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  shadowTexture = new THREE.CanvasTexture(canvas)
  return shadowTexture
}

/** Cheap blob shadow — much lighter than real shadow maps across many views. */
export function ShadowDisc({ radius = 1.5, opacity = 1, y = 0.001 }: { radius?: number; opacity?: number; y?: number }) {
  const map = useMemo(() => getShadowTexture(), [])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} renderOrder={-1}>
      <planeGeometry args={[radius * 2, radius * 2]} />
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}

/**
 * Turntable that idles slowly and "pops up" when active: the model rises,
 * grows a little and leans towards the pointer.
 */
export function Showcase({
  children,
  active,
  pointer,
  baseScale = 1,
  idleSpeed = 0.25,
}: {
  children: ReactNode
  active: boolean
  /** Pointer inside the card, each axis in -1..1. */
  pointer?: { x: number; y: number }
  baseScale?: number
  idleSpeed?: number
}) {
  const outer = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const reduced = usePrefersReducedMotion()

  useFrame((_, delta) => {
    const o = outer.current
    const s = spin.current
    if (!o || !s) return
    const dt = Math.min(delta, 0.1)
    if (!reduced) s.rotation.y += dt * (active ? idleSpeed * 2.4 : idleSpeed)
    const targetScale = baseScale * (active ? 1.12 : 1)
    const scale = THREE.MathUtils.damp(o.scale.x, targetScale, 6, dt)
    o.scale.setScalar(scale)
    o.position.y = THREE.MathUtils.damp(o.position.y, active ? 0.15 : 0, 6, dt)
    o.rotation.x = THREE.MathUtils.damp(o.rotation.x, active && pointer ? pointer.y * 0.18 : 0, 5, dt)
    o.rotation.z = THREE.MathUtils.damp(o.rotation.z, active && pointer ? -pointer.x * 0.12 : 0, 5, dt)
  })

  return (
    <group ref={outer} scale={baseScale}>
      <group ref={spin}>{children}</group>
    </group>
  )
}
