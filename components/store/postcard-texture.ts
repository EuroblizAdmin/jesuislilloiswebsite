"use client"

// Draws postcard faces onto 2D canvases so they can be used as three.js
// textures. Front = vintage "Greetings from Lille" art; back = story + stamp.

import * as THREE from "three"
import type { Postcard } from "@/lib/store/products"

type Lang = "en" | "fr"

const PAPER = "#f6efe3"
const INK = "#1c262f"
const SERIF = "Georgia, 'Times New Roman', serif"

const cache = new Map<string, THREE.CanvasTexture>()

function makeCanvas(width: number) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = Math.round(width / 1.5)
  return canvas
}

function finish(canvas: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ""
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

export function postcardFront(card: Postcard, lang: Lang, width = 1024): THREE.CanvasTexture {
  const key = `front:${card.id}:${lang}:${width}`
  const hit = cache.get(key)
  if (hit) return hit

  const canvas = makeCanvas(width)
  const ctx = canvas.getContext("2d")!
  const W = canvas.width
  const H = canvas.height
  const u = W / 100

  // paper border
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)

  // sky
  const m = 3.2 * u
  const sky = ctx.createLinearGradient(0, m, 0, H - m)
  sky.addColorStop(0, card.palette.skyTop)
  sky.addColorStop(1, card.palette.skyBottom)
  ctx.fillStyle = sky
  ctx.fillRect(m, m, W - 2 * m, H - 2 * m)

  // sun / moon with rays
  ctx.save()
  ctx.globalAlpha = 0.18
  ctx.fillStyle = "#ffffff"
  for (let i = 0; i < 16; i++) {
    ctx.beginPath()
    const a0 = (i / 16) * Math.PI * 2
    ctx.moveTo(W * 0.5, H * 0.62)
    ctx.arc(W * 0.5, H * 0.62, W, a0, a0 + Math.PI / 32)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
  ctx.fillStyle = "rgba(255,255,255,0.35)"
  ctx.beginPath()
  ctx.arc(W * 0.5, H * 0.62, 18 * u, 0, Math.PI * 2)
  ctx.fill()

  // "Greetings from"
  ctx.fillStyle = "#ffffff"
  ctx.textAlign = "left"
  ctx.font = `italic ${4.2 * u}px ${SERIF}`
  ctx.fillText(lang === "fr" ? "Bons baisers de" : "Greetings from", 7 * u, 12 * u)

  // LILLE — block letters with offset shadow
  ctx.font = `900 ${13 * u}px ${SERIF}`
  ctx.fillStyle = INK
  ctx.fillText("LILLE", 7.6 * u, 25.6 * u)
  ctx.fillStyle = card.palette.accent
  ctx.fillText("LILLE", 7 * u, 25 * u)

  // number stamp, top-right
  ctx.textAlign = "right"
  ctx.font = `700 ${3 * u}px ${SERIF}`
  ctx.fillStyle = "rgba(255,255,255,0.9)"
  ctx.fillText(`N°${String(card.number).padStart(2, "0")}`, W - 7 * u, 10 * u)

  // bottom ribbon with the place
  ctx.fillStyle = "rgba(28,38,47,0.82)"
  ctx.fillRect(m, H - m - 10 * u, W - 2 * m, 10 * u)
  ctx.textAlign = "left"
  ctx.fillStyle = "#ffffff"
  ctx.font = `700 ${4 * u}px ${SERIF}`
  ctx.fillText(lang === "fr" ? card.name_fr : card.name_en, 7 * u, H - m - 3.6 * u)
  ctx.textAlign = "right"
  ctx.font = `italic ${2.8 * u}px ${SERIF}`
  ctx.fillStyle = "rgba(255,255,255,0.8)"
  ctx.fillText(lang === "fr" ? card.place_fr : card.place_en, W - 7 * u, H - m - 3.8 * u)

  const tex = finish(canvas)
  cache.set(key, tex)
  return tex
}

export function postcardBack(card: Postcard, lang: Lang, width = 1024): THREE.CanvasTexture {
  const key = `back:${card.id}:${lang}:${width}`
  const hit = cache.get(key)
  if (hit) return hit

  const canvas = makeCanvas(width)
  const ctx = canvas.getContext("2d")!
  const W = canvas.width
  const H = canvas.height
  const u = W / 100

  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, W, H)

  // divider
  ctx.strokeStyle = "rgba(28,38,47,0.35)"
  ctx.lineWidth = 0.25 * u
  ctx.beginPath()
  ctx.moveTo(W * 0.56, 8 * u)
  ctx.lineTo(W * 0.56, H - 8 * u)
  ctx.stroke()

  // story (left)
  ctx.fillStyle = INK
  ctx.textAlign = "left"
  ctx.font = `700 ${3.6 * u}px ${SERIF}`
  ctx.fillText(lang === "fr" ? card.name_fr : card.name_en, 6 * u, 12 * u)
  ctx.font = `italic ${2.6 * u}px ${SERIF}`
  const lines = wrapText(ctx, lang === "fr" ? card.story_fr : card.story_en, W * 0.47)
  lines.slice(0, 11).forEach((l, i) => ctx.fillText(l, 6 * u, 19 * u + i * 3.6 * u))

  // address lines (right)
  ctx.strokeStyle = "rgba(28,38,47,0.4)"
  for (let i = 0; i < 4; i++) {
    const y = H * 0.5 + i * 7 * u
    ctx.beginPath()
    ctx.moveTo(W * 0.61, y)
    ctx.lineTo(W - 6 * u, y)
    ctx.stroke()
  }

  // stamp with perforations
  const sx = W - 22 * u
  const sy = 6 * u
  const sw = 16 * u
  const sh = 19 * u
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(sx, sy, sw, sh)
  ctx.fillStyle = PAPER
  const r = 0.7 * u
  for (let x = sx; x <= sx + sw; x += 2.2 * u) {
    ctx.beginPath(); ctx.arc(x, sy, r, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(x, sy + sh, r, 0, Math.PI * 2); ctx.fill()
  }
  for (let y = sy; y <= sy + sh; y += 2.2 * u) {
    ctx.beginPath(); ctx.arc(sx, y, r, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(sx + sw, y, r, 0, Math.PI * 2); ctx.fill()
  }
  const g = ctx.createLinearGradient(0, sy + 1.5 * u, 0, sy + sh - 1.5 * u)
  g.addColorStop(0, card.palette.skyTop)
  g.addColorStop(1, card.palette.skyBottom)
  ctx.fillStyle = g
  ctx.fillRect(sx + 1.5 * u, sy + 1.5 * u, sw - 3 * u, sh - 3 * u)
  ctx.fillStyle = "#ffffff"
  ctx.textAlign = "center"
  ctx.font = `900 ${3 * u}px ${SERIF}`
  ctx.fillText("LILLE", sx + sw / 2, sy + sh - 4 * u)
  ctx.font = `700 ${2.2 * u}px ${SERIF}`
  ctx.fillText(`N°${String(card.number).padStart(2, "0")}`, sx + sw / 2, sy + 6 * u)

  // postmark
  ctx.strokeStyle = "rgba(193,18,31,0.55)"
  ctx.lineWidth = 0.35 * u
  ctx.beginPath()
  ctx.arc(sx - 4 * u, sy + 13 * u, 7 * u, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = "rgba(193,18,31,0.55)"
  ctx.font = `700 ${1.8 * u}px ${SERIF}`
  ctx.fillText("JE SUIS LILLOIS", sx - 4 * u, sy + 12.5 * u)
  ctx.fillText("59000 LILLE", sx - 4 * u, sy + 15 * u)
  for (let i = 0; i < 4; i++) {
    ctx.beginPath()
    for (let x = 0; x <= 14 * u; x += u) {
      const y = sy + 9 * u + i * 2.4 * u + Math.sin(x / (1.5 * u)) * 0.6 * u
      if (x === 0) ctx.moveTo(sx - 26 * u + x, y)
      else ctx.lineTo(sx - 26 * u + x, y)
    }
    ctx.stroke()
  }

  // brand line
  ctx.textAlign = "left"
  ctx.fillStyle = "rgba(28,38,47,0.55)"
  ctx.font = `${1.8 * u}px ${SERIF}`
  ctx.fillText("jesuislillois.com", 6 * u, H - 5 * u)

  const tex = finish(canvas)
  cache.set(key, tex)
  return tex
}
