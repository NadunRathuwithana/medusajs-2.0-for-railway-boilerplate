import { NextRequest, NextResponse } from "next/server"
import { revalidateTag } from "next/cache"
import { getBaseURL } from "@lib/util/env"

export const dynamic = "force-dynamic"

const BACKEND = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL
const KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""
const COUNTRY = process.env.NEXT_PUBLIC_DEFAULT_REGION || "lk"

/**
 * Link from the cart reminder email: /api/cart/recover?c=<cart id>&code=<promo>
 * Puts the shopper back on their cart (on any device), adds the code, and
 * opens checkout. A cart that is gone or already ordered goes to the shop.
 */
export async function GET(req: NextRequest) {
  const base = getBaseURL().replace(/\/$/, "")
  const sp = req.nextUrl.searchParams
  const cartId = sp.get("c") || ""
  const code = (sp.get("code") || "").toUpperCase()
  const utm = new URLSearchParams()
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
    const v = sp.get(k)
    if (v) utm.set(k, v)
  }
  const go = (path: string) => NextResponse.redirect(`${base}/${COUNTRY}${path}${utm.size ? `?${utm}` : ""}`, 303)

  if (!/^cart_[0-9A-Z]{26}$/.test(cartId) || !BACKEND) return go("/store")

  const headers = { "x-publishable-api-key": KEY, "Content-Type": "application/json" }
  let cart: any = null
  try {
    const r = await fetch(`${BACKEND}/store/carts/${cartId}?fields=id,completed_at,*promotions,*items`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    })
    if (r.ok) cart = (await r.json())?.cart
  } catch {
    // fall through: send them to the shop rather than an error page
  }
  if (!cart || cart.completed_at || !cart.items?.length) return go("/store")

  if (/^[A-Z0-9-]{4,32}$/.test(code)) {
    const existing: string[] = (cart.promotions || []).map((p: any) => p?.code).filter(Boolean)
    if (!existing.includes(code)) {
      try {
        // An expired or used code just isn't added; checkout still opens.
        await fetch(`${BACKEND}/store/carts/${cartId}`, {
          method: "POST",
          headers,
          body: JSON.stringify({ promo_codes: [...existing, code] }),
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        })
      } catch {}
    }
  }

  revalidateTag("carts")
  const res = go("/checkout")
  res.cookies.set("_medusa_cart_id", cartId, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  })
  return res
}
