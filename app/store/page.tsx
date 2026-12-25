import type { Metadata } from "next"
import { createReader } from "@keystatic/core/reader"
import keystaticConfig from "@/keystatic.config"
import { StoreClient } from "@/components/store/store-client"

export const metadata: Metadata = {
  title: "Store — Postcards, Gifts & Souvenirs | Je Suis Lillois",
  description:
    "Interactive postcards of Lille's landmarks. Buy a single postcard or a booklet of 10 and send a story of Lille home.",
}

export default async function StorePage() {
  const reader = createReader(process.cwd(), keystaticConfig)
  const data = await reader.collections.expeditions.all()
  const expeditions = data.map((exp) => ({
    slug: exp.slug,
    title_en: exp.entry.title_en,
    title_fr: exp.entry.title_fr,
  }))

  return <StoreClient expeditions={expeditions} />
}
