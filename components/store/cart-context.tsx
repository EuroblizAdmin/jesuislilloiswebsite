"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { productIds, unitPrice } from "@/lib/store/products"

export type CartItems = Record<string, number>

interface CartContextValue {
  items: CartItems
  count: number
  totalCents: number
  isOpen: boolean
  setOpen: (open: boolean) => void
  add: (id: string, qty?: number) => void
  setQty: (id: string, qty: number) => void
  clear: () => void
}

const STORAGE_KEY = "jsl-store-cart"
const MAX_QTY = 50
const valid = new Set<string>(productIds)

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItems>({})
  const [isOpen, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as CartItems
        const clean: CartItems = {}
        for (const [id, qty] of Object.entries(parsed)) {
          if (valid.has(id) && Number.isInteger(qty) && qty > 0) clean[id] = Math.min(qty, MAX_QTY)
        }
        setItems(clean)
      }
    } catch {
      // storage unavailable — cart just won't persist
    }
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (!loaded) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // ignore
    }
  }, [items, loaded])

  const setQty = useCallback((id: string, qty: number) => {
    if (!valid.has(id)) return
    setItems((prev) => {
      const next = { ...prev }
      const q = Math.max(0, Math.min(MAX_QTY, Math.round(qty)))
      if (q === 0) delete next[id]
      else next[id] = q
      return next
    })
  }, [])

  const add = useCallback((id: string, qty = 1) => {
    if (!valid.has(id)) return
    setItems((prev) => ({ ...prev, [id]: Math.min(MAX_QTY, (prev[id] ?? 0) + qty) }))
  }, [])

  const clear = useCallback(() => setItems({}), [])

  const value = useMemo<CartContextValue>(() => {
    let count = 0
    let totalCents = 0
    for (const [id, qty] of Object.entries(items)) {
      count += qty
      totalCents += unitPrice(id) * qty
    }
    return { items, count, totalCents, isOpen, setOpen, add, setQty, clear }
  }, [items, isOpen, add, setQty, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error("useCart must be used within CartProvider")
  return ctx
}
