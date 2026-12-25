"use client"

import { useMemo, useState } from "react"
import dynamic from "next/dynamic"
import { View } from "@react-three/drei"
import { ArrowDown, Check, MousePointerClick, Plus } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/contexts/language-context"
import { cn } from "@/lib/utils"
import {
  BOOKLET_ID,
  BOOKLET_PRICE_CENTS,
  formatPrice,
  POSTCARD_PRICE_CENTS,
  postcardById,
  postcards,
} from "@/lib/store/products"
import { CartProvider, useCart } from "./cart-context"
import { CartButton, CartSheet } from "./cart-sheet"
import { PostcardCard } from "./postcard-card"
import { PostcardDialog } from "./postcard-dialog"
import { StageLights } from "./scene-kit"
import { BookletStack, FitCamera, LilleIsland, useIslandHover } from "./store-scenes"
import { storeSerif } from "./fonts"

const StoreCanvas = dynamic(() => import("./store-canvas"), { ssr: false })

export interface ExpeditionTitle {
  slug: string
  title_en: string
  title_fr: string
}

export function StoreClient({ expeditions }: { expeditions: ExpeditionTitle[] }) {
  return (
    <CartProvider>
      <StorePage expeditions={expeditions} />
    </CartProvider>
  )
}

const BEYOND = "__beyond"

function StorePage({ expeditions }: { expeditions: ExpeditionTitle[] }) {
  const { t, language } = useLanguage()
  const [openCard, setOpenCard] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>("all")

  const expeditionTitles = useMemo(
    () => Object.fromEntries(expeditions.map((e) => [e.slug, language === "fr" ? e.title_fr : e.title_en])),
    [expeditions, language],
  )

  // Only offer filters for expeditions that actually have postcards.
  const filters = useMemo(() => {
    const used = new Set(postcards.flatMap((p) => p.expeditions))
    return expeditions.filter((e) => used.has(e.slug))
  }, [expeditions])

  const visible = postcards.filter((p) => {
    if (filter === "all") return true
    if (filter === BEYOND) return p.expeditions.length === 0
    return p.expeditions.includes(filter)
  })

  return (
    <main className={cn(storeSerif.variable, "min-h-screen bg-background")}>
      <Navbar />

      {/* ------------------------------------------------------------ Hero */}
      <section className="relative -mt-16 overflow-hidden bg-[linear-gradient(180deg,#fde4cf_0%,#f6efe3_70%)] pt-16 text-[#1c262f]">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-10 bottom-0 select-none font-serif text-[22vw] leading-none text-[#1c262f]/[0.04]"
        >
          LILLE
        </span>
        <div className="container relative mx-auto grid max-w-7xl items-center gap-6 px-4 pb-12 pt-10 lg:grid-cols-[1fr_1.15fr] lg:pb-20 lg:pt-16">
          <div className="max-w-xl">
            <p className="inline-flex items-center rounded-full bg-primary/10 px-3.5 py-1.5 text-sm font-medium text-primary">
              {t.store.eyebrow}
            </p>
            <h1 className="mt-5 font-serif text-5xl leading-[1.05] md:text-6xl">{t.store.title}</h1>
            <p className="mt-6 text-lg leading-relaxed text-[#1c262f]/75">{t.store.intro}</p>
            <p className="mt-3 text-lg font-medium">{t.store.intro2}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full px-6">
                <a href="#postcards">
                  {t.store.shopCta} <ArrowDown />
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full border-[#1c262f]/20 bg-transparent px-6">
                <a href="#booklet">{t.store.bookletCta}</a>
              </Button>
            </div>
          </div>

          <div className="relative">
            <View className="relative h-[380px] w-full sm:h-[460px] lg:h-[560px]">
              <FitCamera position={[0, 7.7, 12.9]} lookAt={[0, 0.1, 0]} fov={36} baseAspect={1.15} />
              <StageLights />
              <LilleIsland onSelect={setOpenCard} />
            </View>
            <IslandHint />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- Postcards */}
      <section id="postcards" className="scroll-mt-20 bg-background py-20">
        <div className="container mx-auto max-w-7xl px-4">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-serif text-4xl text-foreground md:text-5xl">{t.store.gridTitle}</h2>
            <div className="mx-auto mt-4 h-1 w-20 rounded-full bg-primary" />
            <p className="mt-5 text-lg text-muted-foreground">{t.store.gridSubtitle}</p>
          </div>

          <div className="-mx-4 mt-10 flex scroll-px-4 snap-x gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:justify-center md:overflow-visible md:px-0 md:pb-0" role="tablist">
            {[
              { id: "all", label: t.store.filterAll },
              ...filters.map((e) => ({ id: e.slug, label: language === "fr" ? e.title_fr : e.title_en })),
              { id: BEYOND, label: t.store.filterBeyond },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "shrink-0 snap-start whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  filter === f.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground/80 hover:border-primary/50 hover:text-primary",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:gap-8">
            {visible.map((card) => (
              <PostcardCard key={card.id} card={card} expeditionTitles={expeditionTitles} onOpen={setOpenCard} />
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- Booklet */}
      <BookletSection />

      <Footer />

      <PostcardDialog cardId={openCard} onChange={setOpenCard} expeditionTitles={expeditionTitles} />
      <CartButton />
      <CartSheet />
      <StoreCanvas />
    </main>
  )
}

/** Only this label re-renders when the hovered landmark changes. */
function IslandHint() {
  const { t, language } = useLanguage()
  const hovered = useIslandHover()
  const card = hovered ? postcardById.get(hovered) : null
  return (
    <p className="mx-auto -mt-2 flex w-fit items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-sm shadow-sm backdrop-blur">
      <MousePointerClick className="size-4 text-primary" />
      {card ? (
        <span className="font-serif text-base">{language === "fr" ? card.name_fr : card.name_en}</span>
      ) : (
        <span className="text-[#1c262f]/70">{t.store.islandHint}</span>
      )}
    </p>
  )
}

function BookletSection() {
  const { t, language } = useLanguage()
  const { add, setOpen } = useCart()
  const [spread, setSpread] = useState(false)
  const [added, setAdded] = useState(false)
  const savings = postcards.length * POSTCARD_PRICE_CENTS - BOOKLET_PRICE_CENTS

  return (
    <section id="booklet" className="scroll-mt-20 bg-[#1c262f] py-20 text-white">
      <div className="container mx-auto grid max-w-7xl items-center gap-10 px-4 lg:grid-cols-2">
        <div
          onPointerEnter={() => setSpread(true)}
          onPointerLeave={() => setSpread(false)}
          onClick={() => setSpread((s) => !s)}
          className="relative cursor-pointer"
        >
          <div aria-hidden className="absolute inset-x-10 bottom-6 h-24 rounded-full bg-primary/30 blur-3xl" />
          <View className="relative h-[340px] w-full sm:h-[420px]">
            <FitCamera position={[0, 1.2, 4.9]} lookAt={[0, 0.75, 0]} fov={34} baseAspect={1.4} />
            <StageLights />
            <BookletStack lang={language} spread={spread} />
          </View>
        </div>

        <div className="max-w-lg">
          <span className="inline-block rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium">
            {t.store.booklet.badge}
          </span>
          <h2 className="mt-5 font-serif text-4xl leading-tight md:text-5xl">{t.store.booklet.title}</h2>
          <p className="mt-5 text-lg leading-relaxed text-white/75">{t.store.booklet.text}</p>
          <ul className="mt-6 space-y-2 text-white/85">
            <li className="flex items-center gap-2">
              <Check className="size-4 text-primary" /> {t.store.booklet.includes}
            </li>
            <li className="flex items-center gap-2">
              <Check className="size-4 text-primary" />
              {t.store.booklet.save.replace("{amount}", formatPrice(savings, language))}
            </li>
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <span className="text-3xl font-semibold tabular-nums">{formatPrice(BOOKLET_PRICE_CENTS, language)}</span>
            <Button
              size="lg"
              className="rounded-full px-6"
              onClick={() => {
                add(BOOKLET_ID)
                setAdded(true)
                setOpen(true)
                window.setTimeout(() => setAdded(false), 1400)
              }}
            >
              {added ? <Check /> : <Plus />} {added ? t.store.added : t.store.addToCart}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
