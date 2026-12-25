"use client"

import { useRef, useState, type PointerEvent } from "react"
import { PerspectiveCamera, View } from "@react-three/drei"
import { Box as BoxIcon, Check, Plus } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import { formatPrice, POSTCARD_PRICE_CENTS, type Postcard } from "@/lib/store/products"
import { Landmark } from "./landmarks"
import { ShadowDisc, Showcase, StageLights } from "./scene-kit"
import { useCart } from "./cart-context"

export function PostcardCard({
  card,
  expeditionTitles,
  onOpen,
}: {
  card: Postcard
  expeditionTitles: Record<string, string>
  onOpen: (id: string) => void
}) {
  const { t, language } = useLanguage()
  const { add, setOpen } = useCart()
  const [active, setActive] = useState(false)
  const [justAdded, setJustAdded] = useState(false)
  const pointer = useRef({ x: 0, y: 0 })
  const name = language === "fr" ? card.name_fr : card.name_en
  const place = language === "fr" ? card.place_fr : card.place_en
  const firstExpedition = card.expeditions.map((s) => expeditionTitles[s]).find(Boolean)
  const night = card.model === "treille"

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    pointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    pointer.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1
  }

  function addToCart() {
    add(card.id)
    setJustAdded(true)
    setOpen(true)
    window.setTimeout(() => setJustAdded(false), 1400)
  }

  return (
    <article
      className="group relative flex flex-col rounded-2xl bg-[#f6efe3] p-3 text-[#1c262f] shadow-[0_1px_0_rgba(0,0,0,0.04),0_12px_30px_-12px_rgba(28,38,47,0.35)] ring-1 ring-black/5 transition-[transform,box-shadow] duration-500 hover:-translate-y-1.5 hover:shadow-[0_30px_60px_-20px_rgba(28,38,47,0.45)]"
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => setActive(false)}
      onPointerMove={onPointerMove}
    >
      {/* Picture side */}
      <button
        type="button"
        onClick={() => onOpen(card.id)}
        onFocus={() => setActive(true)}
        onBlur={() => setActive(false)}
        className="relative block aspect-[4/3] w-full overflow-hidden rounded-lg text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
        style={{ background: `linear-gradient(180deg, ${card.palette.skyTop}, ${card.palette.skyBottom})` }}
        aria-label={`${t.store.open3d}: ${name}`}
      >
        {/* sun */}
        <span
          aria-hidden
          className="absolute left-1/2 top-[58%] size-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/30 transition-transform duration-700 group-hover:scale-125"
        />
        <span className="absolute left-3 top-2.5 font-serif text-sm italic text-white/95 drop-shadow">
          {language === "fr" ? "Bons baisers de" : "Greetings from"}
        </span>
        <span
          className="absolute left-3 top-6 font-serif text-3xl tracking-wide drop-shadow-[2px_2px_0_rgba(28,38,47,0.85)]"
          style={{ color: card.palette.accent }}
        >
          LILLE
        </span>

        {/* the live 3D landmark */}
        <View className="absolute inset-0">
          <PerspectiveCamera makeDefault position={[0, 1.9, 5.6]} fov={32} onUpdate={(c) => c.lookAt(0, 1.05, 0)} />
          <StageLights night={night} />
          <Showcase active={active} pointer={pointer.current} baseScale={0.95}>
            <Landmark model={card.model} />
          </Showcase>
          <ShadowDisc radius={1.7} opacity={0.7} />
        </View>

        {/* perforated stamp */}
        <span
          aria-hidden
          className="absolute right-2.5 top-2.5 h-12 w-10 rotate-3 border-[3px] border-dotted border-white bg-white shadow-md"
        >
          <span
            className="grid size-full place-items-center font-serif text-[10px] leading-none text-white"
            style={{ background: card.palette.accent }}
          >
            N°{String(card.number).padStart(2, "0")}
          </span>
        </span>

        <span className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100">
          <BoxIcon className="size-3" /> {t.store.open3d}
        </span>
      </button>

      {/* Writing side */}
      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-serif text-xl leading-tight">{name}</h3>
            <p className="mt-0.5 text-sm text-[#1c262f]/60">{place}</p>
          </div>
          <p className="shrink-0 text-right">
            <span className="block font-semibold tabular-nums">{formatPrice(POSTCARD_PRICE_CENTS, language)}</span>
            <span className="block text-[11px] text-[#1c262f]/50">{t.store.perCard}</span>
          </p>
        </div>

        {firstExpedition && (
          <p className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
            <span className="size-1.5 rounded-full bg-primary" /> {t.store.onExpedition}: {firstExpedition}
          </p>
        )}

        <div className="min-h-4 flex-1" />
        <button
          type="button"
          onClick={addToCart}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#1c262f]/25 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          {justAdded ? <Check className="size-4" /> : <Plus className="size-4" />}
          {justAdded ? t.store.added : t.store.addToCart}
        </button>
      </div>
    </article>
  )
}
