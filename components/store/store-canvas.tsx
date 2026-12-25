"use client"

import { Canvas } from "@react-three/fiber"
import { View } from "@react-three/drei"

/**
 * One WebGL canvas fixed over the viewport. Every <View> on the page (cards,
 * hero island, booklet) renders into it through scissoring, so we can show
 * a dozen live 3D scenes without hitting the browser's WebGL context limit.
 */
export default function StoreCanvas() {
  return (
    <Canvas
      eventSource={document.body}
      eventPrefix="client"
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 10 }}
    >
      <View.Port />
    </Canvas>
  )
}
