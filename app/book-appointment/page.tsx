import { createReader } from '@keystatic/core/reader'
import keystaticConfig from '@/keystatic.config'
import { BookingForm } from './booking-form'

export default async function BookAppointmentPage() {
  const reader = createReader(process.cwd(), keystaticConfig)
  const data = await reader.collections.expeditions.all()

  const expeditions = data.map(exp => ({
    slug: exp.slug,
    title_en: exp.entry.title_en,
    title_fr: exp.entry.title_fr,
    tagline_en: exp.entry.tagline_en,
    tagline_fr: exp.entry.tagline_fr,
  }))

  return <BookingForm expeditions={expeditions} />
}
