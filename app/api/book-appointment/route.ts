import { NextResponse } from "next/server"
import { createReader } from "@keystatic/core/reader"
import keystaticConfig from "@/keystatic.config"
import { escapeHtml, mailConfigured, sendToOwner } from "@/lib/mailer"
import { bookingFields, createBookingSchema, toDateString, type BookingField } from "@/lib/booking-schema"

export const runtime = "nodejs"

// --- Spam protection settings -------------------------------------------
const MAX_BODY_BYTES = 10_000
const MIN_FILL_MS = 3_000 // humans need more than 3s to fill this form
const RATE_LIMIT = 5 // submissions ...
const RATE_WINDOW_MS = 10 * 60_000 // ... per IP per 10 minutes

// In-memory limiter. Fine for one server / local dev. On Vercel each
// serverless instance has its own memory, so for strict limits use a shared
// store (Upstash Redis / Vercel KV) or Vercel Firewall rate limiting.
const hits = new Map<string, number[]>()

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter(t => now - t < RATE_WINDOW_MS)
  if (recent.length >= RATE_LIMIT) {
    hits.set(ip, recent)
    return true
  }
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5_000) {
    for (const [k, v] of hits) if (v.every(t => now - t >= RATE_WINDOW_MS)) hits.delete(k)
  }
  return false
}

function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown"
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin")
  if (!origin) return false
  try {
    return new URL(origin).host === req.headers.get("host")
  } catch {
    return false
  }
}

const json = (body: object, status = 200) => NextResponse.json(body, { status })

export async function POST(req: Request) {
  // 1. Only accept posts coming from our own site
  if (!sameOrigin(req)) return json({ ok: false, error: "forbidden" }, 403)

  // 2. Rate limit per IP
  if (rateLimited(clientIp(req))) {
    return json({ ok: false, error: "rate_limited" }, 429)
  }

  // 3. Body size + JSON checks
  const raw = await req.text()
  if (raw.length > MAX_BODY_BYTES) return json({ ok: false, error: "too_large" }, 413)
  let body: Record<string, unknown>
  try {
    body = JSON.parse(raw)
    if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Error()
  } catch {
    return json({ ok: false, error: "bad_request" }, 400)
  }

  // 4. Honeypot: real users never see/fill this field. Bots do.
  //    Pretend success so the bot doesn't learn it was caught.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return json({ ok: true })
  }

  // 5. Time trap: submitted faster than a human could fill the form
  const elapsed = Number(body.elapsedMs)
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) {
    return json({ ok: true })
  }

  // 6. Full validation against the real expedition list
  const reader = createReader(process.cwd(), keystaticConfig)
  const slugs = await reader.collections.expeditions.list()
  const yesterday = new Date(Date.now() - 24 * 3600_000) // slack for client timezones
  const schema = createBookingSchema({ expeditionSlugs: slugs, minDate: toDateString(yesterday) })
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    const fields: Partial<Record<BookingField, string>> = {}
    for (const issue of parsed.error.issues) {
      const k = issue.path[0] as BookingField
      if ((bookingFields as readonly string[]).includes(k) && !fields[k]) fields[k] = issue.message
    }
    return json({ ok: false, error: "validation", fields }, 400)
  }

  const booking = parsed.data

  // Look up the expedition's human-readable title for the email.
  const entry = await reader.collections.expeditions.read(booking.service)
  const rawTitle = entry?.title_en as unknown
  const expedition =
    (typeof rawTitle === "string" ? rawTitle : (rawTitle as { name?: string } | undefined)?.name) || booking.service

  const fullName = `${booking.firstName} ${booking.lastName}`
  const rows: [string, string][] = [
    ["Expedition", expedition],
    ["Date", booking.date],
    ["Time", booking.time],
    ["Guests", String(booking.guests)],
    ["Name", fullName],
    ["Email", booking.email],
    ["Phone", booking.phone],
    ["Message", booking.message || "—"],
  ]

  if (!mailConfigured()) {
    // Local dev without SMTP: keep working, just log. In production this is a misconfiguration.
    console.warn("[book-appointment] SMTP not configured; booking not emailed:", booking)
    return process.env.NODE_ENV === "production" ? json({ ok: false, error: "mail_not_configured" }, 500) : json({ ok: true })
  }

  try {
    await sendToOwner({
      subject: `New booking: ${expedition} — ${booking.date} ${booking.time}`,
      replyTo: booking.email,
      text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
      html:
        `<h2>New expedition booking</h2><table cellpadding="6" style="border-collapse:collapse">` +
        rows
          .map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${escapeHtml(v).replace(/\n/g, "<br>")}</td></tr>`)
          .join("") +
        `</table><p>Reply to this email to write to ${escapeHtml(fullName)}.</p>`,
    })
  } catch (err) {
    console.error("[book-appointment] email failed:", err)
    return json({ ok: false, error: "send_failed" }, 502)
  }

  return json({ ok: true })
}
