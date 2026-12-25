"use client"

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import * as THREE from "three"
import { ArrowRight, ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, ShoppingBag } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/contexts/language-context"
import { formatPrice, POSTCARD_PRICE_CENTS, postcards, type Postcard } from "@/lib/store/products"
import { Landmark } from "./landmarks"
import { postcardBack, postcardFront } from "./postcard-texture"
import { ShadowDisc, StageLights, usePrefersReducedMotion } from "./scene-kit"
import { useCart } from "./cart-context"
import { storeSerif } from "./fonts"

const CARD_W = 3
const CARD_D = 2
const CARD_T = 0.03

function PopUpPostcard({ card, lang, flipped }: { card: Postcard; lang: "en" | "fr"; flipped: boolean }) {
  const flip = useRef<THREE.Group>(null)
  const popup = useRef<THREE.Group>(null)
  const reduced = usePrefersReducedMotion()
  const front = useMemo(() => postcardFront(card, lang, 1536), [card, lang])
  const back = useMemo(() => postcardBack(card, lang, 1536), [card, lang])

  // restart the pop-up animation whenever the card changes
  useEffect(() => {
    popup.current?.scale.setScalar(0.001)
  }, [card.id])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1)
    const f = flip.current
    const p = popup.current
    if (!f || !p) return
    const target = flipped ? Math.PI : 0
    f.rotation.x = reduced ? target : THREE.MathUtils.damp(f.rotation.x, target, 5, dt)
    // a little hop while turning over
    f.position.y = Math.sin(f.rotation.x) * 0.8
    const popTarget = flipped ? 0.001 : 0.62
    const k = flipped ? 14 : 4
    p.scale.setScalar(reduced ? popTarget : THREE.MathUtils.damp(p.scale.x, popTarget, k, dt))
    // gentle breathing while open
    if (!flipped && !reduced) p.rotation.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.35
  })

  return (
    <group ref={flip}>
      {/* card body */}
      <mesh>
        <boxGeometry args={[CARD_W, CARD_T, CARD_D]} />
        <meshStandardMaterial color="#efe6d6" roughness={0.9} />
      </mesh>
      {/* front, facing up */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, CARD_T / 2 + 0.001, 0]}>
        <planeGeometry args={[CARD_W, CARD_D]} />
        <meshStandardMaterial map={front} roughness={0.85} />
      </mesh>
      {/* back, facing down (seen after flipping) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -CARD_T / 2 - 0.001, 0]}>
        <planeGeometry args={[CARD_W, CARD_D]} />
        <meshStandardMaterial map={back} roughness={0.9} />
      </mesh>
      {/* the landmark pops up out of the card */}
      <group ref={popup} position={[0, CARD_T / 2, -0.05]} scale={0.001}>
        <Landmark model={card.model} />
        <ShadowDisc radius={1.6} opacity={0.55} y={0.002} />
      </group>
    </group>
  )
}

export function PostcardDialog({
  cardId,
  onChange,
  expeditionTitles,
}: {
  cardId: string | null
  onChange: (id: string | null) => void
  expeditionTitles: Record<string, string>
}) {
  const { t, language } = useLanguage()
  const { add, setOpen: setCartOpen } = useCart()
  const [flipped, setFlipped] = useState(false)
  const [qty, setQty] = useState(1)

  const index = postcards.findIndex((p) => p.id === cardId)
  const card = index >= 0 ? postcards[index] : null

  useEffect(() => {
    setFlipped(false)
    setQty(1)
  }, [cardId])

  if (!card) return <Dialog open={false} />

  const name = language === "fr" ? card.name_fr : card.name_en
  const place = language === "fr" ? card.place_fr : card.place_en
  const story = language === "fr" ? card.story_fr : card.story_en
  const go = (step: number) => onChange(postcards[(index + step + postcards.length) % postcards.length].id)

  return (
    <Dialog open onOpenChange={(open) => !open && onChange(null)}>
      <DialogContent
        className={`${storeSerif.variable} max-h-[95vh] gap-0 overflow-y-auto border-0 bg-[#f6efe3] p-0 text-[#1c262f] sm:max-w-5xl md:grid md:grid-cols-[1.45fr_1fr] md:overflow-hidden`}
      >
        {/* 3D stage */}
        <div
          className="relative h-[46vh] min-h-72 md:h-[620px]"
          style={{ background: `radial-gradient(120% 90% at 50% 15%, ${card.palette.skyBottom}, ${card.palette.skyTop})` }}
        >
          <Canvas camera={{ position: [0, 3.1, 3.9], fov: 40 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
            <Suspense fallback={null}>
              <StageLights night={card.model === "treille"} />
              <PopUpPostcard card={card} lang={language} flipped={flipped} />
              <ShadowDisc radius={2.4} opacity={0.45} y={-0.5} />
              <OrbitControls
                enablePan={false}
                minDistance={3}
                maxDistance={8}
                minPolarAngle={0.2}
                maxPolarAngle={1.35}
                target={[0, 0.4, 0]}
              />
            </Suspense>
          </Canvas>

          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
            <span className="rounded-full bg-black/40 px-3 py-1 text-xs text-white backdrop-blur">{t.store.dragHint}</span>
          </div>
          <div className="absolute left-3 top-3 flex gap-2">
            <Button size="icon-sm" variant="secondary" className="rounded-full bg-white/80 backdrop-blur" onClick={() => go(-1)} aria-label="Previous">
              <ChevronLeft />
            </Button>
            <Button size="icon-sm" variant="secondary" className="rounded-full bg-white/80 backdrop-blur" onClick={() => go(1)} aria-label="Next">
              <ChevronRight />
            </Button>
          </div>
        </div>

        {/* Details */}
        <div className="flex flex-col gap-5 p-6 md:overflow-y-auto md:p-8">
          <div>
            <p className="text-sm font-medium text-primary">{place}</p>
            <DialogTitle className="mt-2 font-serif text-4xl font-normal leading-tight">{name}</DialogTitle>
            <DialogDescription className="mt-4 font-serif text-lg italic leading-relaxed text-[#1c262f]/75">
              {story}
            </DialogDescription>
          </div>

          <Button variant="outline" className="w-fit border-[#1c262f]/20 bg-transparent" onClick={() => setFlipped((f) => !f)}>
            <RotateCcw className={`transition-transform duration-500 ${flipped ? "-rotate-180" : ""}`} />
            {flipped ? t.store.flipBack : t.store.flip}
          </Button>

          {card.expeditions.length > 0 && (
            <div className="rounded-xl border border-dashed border-[#1c262f]/20 p-4">
              <p className="text-sm font-medium text-[#1c262f]/60">{t.store.featuredIn}</p>
              <ul className="mt-2 space-y-1.5">
                {card.expeditions.map((slug) => (
                  <li key={slug}>
                    <Link href={`/expedition/${slug}`} className="group inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
                      {expeditionTitles[slug] ?? slug}
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-auto space-y-3 border-t border-[#1c262f]/10 pt-5">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-semibold tabular-nums">{formatPrice(POSTCARD_PRICE_CENTS * qty, language)}</span>
              <div className="flex items-center rounded-full border border-[#1c262f]/20" aria-label={t.store.quantity}>
                <Button variant="ghost" size="icon-sm" className="rounded-full" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="-1">
                  <Minus />
                </Button>
                <span className="w-8 text-center tabular-nums">{qty}</span>
                <Button variant="ghost" size="icon-sm" className="rounded-full" onClick={() => setQty((q) => Math.min(50, q + 1))} aria-label="+1">
                  <Plus />
                </Button>
              </div>
            </div>
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                add(card.id, qty)
                onChange(null)
                setCartOpen(true)
              }}
            >
              <ShoppingBag /> {t.store.addToCart}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
