"use client"

import { useRef, useState, type FormEvent } from "react"
import { Minus, Plus, ShoppingBag, Trash2, CheckCircle2 } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useLanguage } from "@/contexts/language-context"
import { BOOKLET_ID, formatPrice, postcardById, unitPrice } from "@/lib/store/products"
import { useCart } from "./cart-context"
import { storeSerif } from "./fonts"

type Status = "idle" | "sending" | "success" | "error" | "rate_limited"

export function CartButton() {
  const { count, setOpen } = useCart()
  const { t } = useLanguage()
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-xl shadow-primary/30 transition hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
      aria-label={`${t.store.cart.button} (${count})`}
    >
      <ShoppingBag className="size-5" />
      <span className="hidden sm:inline">{t.store.cart.button}</span>
      <span className="grid min-w-6 place-items-center rounded-full bg-white px-1.5 text-xs font-bold text-primary tabular-nums">{count}</span>
    </button>
  )
}

export function CartSheet() {
  const { items, totalCents, isOpen, setOpen, setQty, clear } = useCart()
  const { t, language } = useLanguage()
  const [status, setStatus] = useState<Status>("idle")
  const openedAt = useRef(0)

  const entries = Object.entries(items)
  const nameOf = (id: string) => {
    if (id === BOOKLET_ID) return t.store.booklet.title
    const card = postcardById.get(id)
    return card ? (language === "fr" ? card.name_fr : card.name_en) : id
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setStatus("sending")
    try {
      const res = await fetch("/api/store/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          note: form.get("note"),
          website: form.get("website"),
          elapsedMs: Date.now() - openedAt.current,
          items: entries.map(([id, qty]) => ({ id, qty })),
        }),
      })
      if (res.status === 429) return setStatus("rate_limited")
      const data = (await res.json()) as { ok: boolean }
      if (!data.ok) return setStatus("error")
      clear()
      setStatus("success")
    } catch {
      setStatus("error")
    }
  }

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        setOpen(open)
        if (open) {
          openedAt.current = Date.now()
          if (status !== "sending") setStatus("idle")
        }
      }}
    >
      <SheetContent className={`${storeSerif.variable} w-full gap-0 overflow-y-auto sm:max-w-md`}>
        <SheetHeader className="border-b">
          <SheetTitle className="font-serif text-2xl">{t.store.cart.title}</SheetTitle>
          <SheetDescription className="sr-only">{t.store.cart.checkoutText}</SheetDescription>
        </SheetHeader>

        {status === "success" ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <CheckCircle2 className="size-12 text-chart-3" />
            <p className="text-lg">{t.store.cart.success}</p>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t.store.cart.continue}
            </Button>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center text-muted-foreground">
            <ShoppingBag className="size-10" />
            <p>{t.store.cart.empty}</p>
          </div>
        ) : (
          <>
            <ul className="divide-y px-4">
              {entries.map(([id, qty]) => (
                <li key={id} className="flex items-center gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{nameOf(id)}</p>
                    <p className="text-sm text-muted-foreground tabular-nums">{formatPrice(unitPrice(id), language)}</p>
                  </div>
                  <div className="flex items-center rounded-full border">
                    <Button variant="ghost" size="icon-sm" className="rounded-full" onClick={() => setQty(id, qty - 1)} aria-label="-1">
                      <Minus />
                    </Button>
                    <span className="w-7 text-center text-sm tabular-nums">{qty}</span>
                    <Button variant="ghost" size="icon-sm" className="rounded-full" onClick={() => setQty(id, qty + 1)} aria-label="+1">
                      <Plus />
                    </Button>
                  </div>
                  <Button variant="ghost" size="icon-sm" onClick={() => setQty(id, 0)} aria-label={t.store.cart.remove}>
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-y bg-secondary/50 px-4 py-4 text-lg font-semibold">
              <span>{t.store.cart.total}</span>
              <span className="tabular-nums">{formatPrice(totalCents, language)}</span>
            </div>

            <form onSubmit={onSubmit} className="space-y-4 p-4">
              <div>
                <h3 className="font-serif text-xl">{t.store.cart.checkoutTitle}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t.store.cart.checkoutText}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="order-name">{t.store.cart.name}</Label>
                <Input id="order-name" name="name" required minLength={2} maxLength={100} autoComplete="name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order-email">{t.store.cart.email}</Label>
                <Input id="order-email" name="email" type="email" required maxLength={200} autoComplete="email" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="order-note">{t.store.cart.note}</Label>
                <Textarea id="order-note" name="note" maxLength={1000} placeholder={t.store.cart.notePlaceholder} />
              </div>
              {/* honeypot */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
              {(status === "error" || status === "rate_limited") && (
                <p className="text-sm text-destructive" role="alert">
                  {status === "error" ? t.store.cart.error : t.store.cart.rateLimited}
                </p>
              )}
              <Button type="submit" className="w-full" size="lg" disabled={status === "sending"}>
                {status === "sending" ? t.store.cart.sending : t.store.cart.submit}
              </Button>
            </form>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
