import crypto from "crypto"
import { isGuestPlaceholderEmail } from "./guest-email"

/**
 * TikTok Events API purchase, so orders finished after the customer closed the
 * tab still reach TikTok. Off unless TIKTOK_EVENTS_API_TOKEN is set. The
 * browser pixel sends the same event name and event_id (the order id), so
 * TikTok keeps one copy.
 */
const PIXEL = process.env.TIKTOK_PIXEL_ID || "DCRCDAJC77U2DH3IEKAG"
const sha = (v: string) => crypto.createHash("sha256").update(v).digest("hex")

const phoneLK = (raw?: string | null) => {
  let d = String(raw || "").replace(/\D/g, "")
  if (d.startsWith("00")) d = d.slice(2)
  if (d.startsWith("0")) d = "94" + d.slice(1)
  if (d.length === 9) d = "94" + d
  return d ? `+${d}` : ""
}

export function tiktokPurchase(order: any) {
  const m = order.metadata || {}
  const lkr = String(order.currency_code || "lkr").toLowerCase() === "lkr"
  // TikTok does not accept LKR. Keep in step with the storefront's rate.
  const rate = Number(process.env.TIKTOK_LKR_PER_USD) || 333
  const amount = (n: unknown) => (lkr ? Math.round(((Number(n) || 0) / rate) * 100) / 100 : Number(n) || 0)
  const email = String(order.email || "").trim().toLowerCase()
  const phone = phoneLK(order.shipping_address?.phone || m.contact_phone)
  const user: Record<string, string> = {}
  if (email && !isGuestPlaceholderEmail(email)) user.email = sha(email)
  if (phone) user.phone = sha(phone)
  if (order.customer_id) user.external_id = sha(order.customer_id)
  if (m.ttclid) user.ttclid = m.ttclid
  if (m.ttp) user.ttp = m.ttp
  if (m.client_ip_address) user.ip = m.client_ip_address
  if (m.client_user_agent) user.user_agent = m.client_user_agent
  const test = process.env.TIKTOK_TEST_EVENT_CODE
  return {
    event_source: "web",
    event_source_id: PIXEL,
    ...(test ? { test_event_code: test } : {}),
    data: [
      {
        event: "Purchase",
        event_time: Math.floor(new Date(order.created_at || Date.now()).getTime() / 1000),
        event_id: order.id,
        user,
        page: { url: m.event_source_url || `${process.env.STORE_URL || "https://cardle.lk"}/lk/checkout` },
        properties: {
          order_id: order.id,
          content_type: "product",
          currency: lkr ? "USD" : String(order.currency_code).toUpperCase(),
          value: amount(order.total),
          contents: (order.items || [])
            .filter((i: any) => i?.metadata?.packing !== true)
            .map((i: any) => ({
              content_id: i.variant_sku || i.variant_id || i.id,
              content_name: i.product_title || i.title,
              quantity: Number(i.quantity) || 1,
              price: amount(i.unit_price),
            })),
        },
      },
    ],
  }
}

export async function sendTikTokPurchase(order: any) {
  const token = process.env.TIKTOK_EVENTS_API_TOKEN
  if (!token || !order?.id) return
  try {
    const r = await fetch("https://business-api.tiktok.com/open_api/v1.3/event/track/", {
      method: "POST",
      headers: { "Access-Token": token, "Content-Type": "application/json" },
      body: JSON.stringify(tiktokPurchase(order)),
      signal: AbortSignal.timeout(10_000),
    })
    const j: any = await r.json().catch(() => ({}))
    // TikTok answers 200 with a non-zero code when it rejects an event.
    if (!r.ok || j?.code !== 0) console.error(`[TikTok] purchase ${order.id} failed: ${r.status} ${j?.code ?? ""} ${j?.message ?? ""}`)
    else console.log(`[TikTok] purchase sent for ${order.id}`)
  } catch (e: any) {
    console.error(`[TikTok] purchase ${order.id} failed: ${e?.message}`)
  }
}
