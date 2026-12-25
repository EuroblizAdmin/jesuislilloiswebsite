import { NextResponse } from "next/server"
import { z } from "zod"
import { BOOKLET_ID, formatPrice, postcardById, productIds, unitPrice } from "@/lib/store/products"
import { escapeHtml, mailConfigured, sendToOwner } from "@/lib/mailer"

// Order *requests* for postcards. No payment is taken here: the request is
// emailed to the owner, who contacts the customer to confirm.

const MAX_BODY_BYTES = 10_000
const MIN_FILL_MS = 2_000
const RATE_LIMIT = 5
const RATE_WINDOW_MS = 10 * 60_000

const hits = new Map<string, number[]>()

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5_000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= RATE_WINDOW_MS)) hits.delete(k)
  }
  return recent.length > RATE_LIMIT
}

const orderSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(200),
  note: z.string().trim().max(1000).optional().default(""),
  items: z
    .array(
      z.object({
        id: z.enum(productIds),
        qty: z.number().int().min(1).max(50),
      }),
    )
    .min(1)
    .max(productIds.length),
})

const json = (body: object, status = 200) => NextResponse.json(body, { status })

export async function POST(req: Request) {
  const origin = req.headers.get("origin")
  try {
    if (!origin || new URL(origin).host !== req.headers.get("host")) return json({ ok: false, error: "forbidden" }, 403)
  } catch {
    return json({ ok: false, error: "forbidden" }, 403)
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown"
  if (rateLimited(ip)) return json({ ok: false, error: "rate_limited" }, 429)

  const raw = await req.text()
  if (raw.length > MAX_BODY_BYTES) return json({ ok: false, error: "too_large" }, 413)

  let body: Record<string, unknown>
  try {
    body = JSON.parse(raw)
    if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Error()
  } catch {
    return json({ ok: false, error: "bad_request" }, 400)
  }

  // Honeypot + time trap: pretend success for bots.
  if (typeof body.website === "string" && body.website.trim() !== "") return json({ ok: true })
  const elapsed = Number(body.elapsedMs)
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) return json({ ok: true })

  const parsed = orderSchema.safeParse(body)
  if (!parsed.success) return json({ ok: false, error: "validation" }, 400)

  const order = parsed.data
  // Prices are always computed server-side from the catalogue.
  const totalCents = order.items.reduce((sum, item) => sum + unitPrice(item.id) * item.qty, 0)

  const lines = order.items.map((item) => {
    const name = item.id === BOOKLET_ID ? "Booklet of 10" : (postcardById.get(item.id)?.name_en ?? item.id)
    return `${item.qty} × ${name} — ${formatPrice(unitPrice(item.id) * item.qty, "en")}`
  })
  const rows: [string, string][] = [
    ["Items", lines.join("\n")],
    ["Total", formatPrice(totalCents, "en")],
    ["Name", order.name],
    ["Email", order.email],
    ["Note", order.note || "—"],
  ]

  if (!mailConfigured()) {
    // Local dev without SMTP: keep working, just log. In production this is a misconfiguration.
    console.warn("[store/order] SMTP not configured; order not emailed:", { ...order, totalCents })
    return process.env.NODE_ENV === "production" ? json({ ok: false, error: "mail_not_configured" }, 500) : json({ ok: true })
  }

  try {
    await sendToOwner({
      subject: `New postcard order: ${order.name} — ${formatPrice(totalCents, "en")}`,
      replyTo: order.email,
      text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
      html:
        `<h2>New postcard order request</h2><table cellpadding="6" style="border-collapse:collapse">` +
        rows
          .map(([k, v]) => `<tr><td><strong>${k}</strong></td><td>${escapeHtml(v).replace(/\n/g, "<br>")}</td></tr>`)
          .join("") +
        `</table><p>Reply to this email to write to ${escapeHtml(order.name)}.</p>`,
    })
  } catch (err) {
    console.error("[store/order] email failed:", err)
    return json({ ok: false, error: "send_failed" }, 502)
  }

  return json({ ok: true })
}
