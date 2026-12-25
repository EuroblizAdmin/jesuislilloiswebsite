import "server-only"
import nodemailer, { type Transporter } from "nodemailer"

// SMTP delivery via Nodemailer. Configure with environment variables
// (see .env.example). Nothing here is exposed to the browser.
//
//   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS   – SMTP credentials
//   MAIL_FROM                                    – "Name <address>" shown as sender (defaults to SMTP_USER)
//   OWNER_EMAIL                                  – inbox that receives bookings

export function mailConfigured(): boolean {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, OWNER_EMAIL } = process.env
  return Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS && OWNER_EMAIL)
}

let transporter: Transporter | null = null

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = implicit TLS, 587 = STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  }
  return transporter
}

export async function sendToOwner(opts: { subject: string; text: string; html: string; replyTo?: string }) {
  await getTransporter().sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: process.env.OWNER_EMAIL,
    replyTo: opts.replyTo, // hitting "Reply" writes straight to the customer
    subject: opts.subject,
    text: opts.text,
    html: opts.html,
  })
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
