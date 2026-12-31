"use client"

import { isGuestPlaceholderEmail } from "@lib/util/guest-email"

// The pixel ID is public (it is in the page source). Live builds only.
export const TIKTOK_PIXEL_ID =
  process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID ||
  (process.env.NODE_ENV === "production" ? "DCRCDAJC77U2DH3IEKAG" : "")

// TikTok does not accept LKR, so rupee values are sent in US dollars.
// Keep in step with TIKTOK_LKR_PER_USD on the backend.
const LKR_PER_USD = Number(process.env.NEXT_PUBLIC_TIKTOK_LKR_PER_USD) || 333

const money = (amount: number, currency?: string | null) => {
  const c = (currency || "LKR").toUpperCase()
  const n = Number(amount) || 0
  return c === "LKR"
    ? { value: Math.round((n / LKR_PER_USD) * 100) / 100, currency: "USD" }
    : { value: n, currency: c }
}

/** Runs once the pixel is on the page; the pixel queues calls while it loads. */
const withPixel = (fn: (ttq: any) => void) => {
  if (typeof window === "undefined" || !TIKTOK_PIXEL_ID) return
  let tries = 0
  const go = () => {
    if (window.ttq?.track) return fn(window.ttq)
    if (tries++ < 50) setTimeout(go, 200)
  }
  go()
}

type Line = { id: string; name?: string; price: number; quantity: number }

export const ttTrack = (
  event: "ViewContent" | "AddToCart" | "InitiateCheckout" | "AddPaymentInfo" | "Purchase",
  o: { lines: Line[]; value: number; currency?: string | null; eventId?: string }
) =>
  withPixel((ttq) =>
    ttq.track(
      event,
      {
        contents: o.lines.map((l) => ({
          content_id: l.id,
          content_type: "product",
          content_name: l.name,
          quantity: l.quantity,
          price: money(l.price, o.currency).value,
        })),
        content_type: "product",
        ...money(o.value, o.currency),
      },
      o.eventId ? { event_id: o.eventId } : undefined
    )
  )

export const ttSearch = (query: string) => withPixel((ttq) => ttq.track("Search", { search_string: query }))

/** Cart or order lines without the internal packing lines. */
export const ttLines = (items: any[] = []): Line[] =>
  items
    .filter((i) => i?.metadata?.packing !== true)
    .map((i) => ({
      id: i.variant_sku || i.variant_id || i.id,
      name: i.product_title || i.title,
      price: Number(i.unit_price) || 0,
      quantity: Number(i.quantity) || 1,
    }))

/** Customer matching. The pixel hashes these in the browser before sending. */
export const ttIdentify = (src: { email?: string | null; phone?: string; customer_id?: string | null }) => {
  const data: Record<string, string> = {}
  const email = (src.email || "").trim().toLowerCase()
  if (email && !isGuestPlaceholderEmail(email)) data.email = email
  if (src.phone) data.phone_number = `+${src.phone}`
  if (src.customer_id) data.external_id = src.customer_id
  if (data.email || data.phone_number) withPixel((ttq) => ttq.identify(data))
}
