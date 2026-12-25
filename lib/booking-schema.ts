import { z } from "zod"

export const TIME_SLOTS = [
  "09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
  "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM",
] as const

export const bookingFields = [
  "service", "date", "time", "firstName", "lastName", "email", "phone", "guests", "message",
] as const
export type BookingField = (typeof bookingFields)[number]

export interface BookingMessages {
  service: string
  date: string
  dateFuture: string
  time: string
  firstName: string
  lastName: string
  email: string
  phone: string
  guests: string
  message: string
}

export const defaultBookingMessages: BookingMessages = {
  service: "Please select an expedition",
  date: "Please pick a date",
  dateFuture: "Date must be today or later",
  time: "Please select a time slot",
  firstName: "First name is required (letters only, 2-50 characters)",
  lastName: "Last name is required (letters only, 2-50 characters)",
  email: "Please enter a valid email address",
  phone: "Please enter a valid phone number (7-15 digits)",
  guests: "Please choose between 1 and 10 guests",
  message: "Message must be 1000 characters or fewer",
}

/** yyyy-MM-dd for a Date in the given (local) calendar, never UTC-shifted. */
export function toDateString(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${m}-${day}`
}

/**
 * Single source of truth for booking validation, used by the form (browser)
 * and by the API route (server).
 * `minDate` is the earliest allowed yyyy-MM-dd (string compare works for ISO dates).
 */
export function createBookingSchema(opts: {
  expeditionSlugs: string[]
  minDate: string
  messages?: BookingMessages
}) {
  const e = opts.messages ?? defaultBookingMessages
  const name = (msg: string) =>
    z.string().trim().min(2, msg).max(50, msg).regex(/^[\p{L}][\p{L}\s'.-]*$/u, msg)

  return z.object({
    service: z.enum(opts.expeditionSlugs as [string, ...string[]], { error: e.service }),
    date: z
      .string({ error: e.date })
      .regex(/^\d{4}-\d{2}-\d{2}$/, e.date)
      .refine(v => !Number.isNaN(Date.parse(v)), e.date)
      .refine(v => v >= opts.minDate, e.dateFuture),
    time: z.enum(TIME_SLOTS, { error: e.time }),
    firstName: name(e.firstName),
    lastName: name(e.lastName),
    email: z.string().trim().max(254, e.email).pipe(z.email(e.email)),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[\d\s().-]+$/, e.phone)
      .refine(v => {
        const digits = v.replace(/\D/g, "").length
        return digits >= 7 && digits <= 15
      }, e.phone),
    guests: z.coerce.number().int().min(1, e.guests).max(10, e.guests),
    message: z.string().max(1000, e.message).default(""),
  })
}

export type BookingData = z.infer<ReturnType<typeof createBookingSchema>>
