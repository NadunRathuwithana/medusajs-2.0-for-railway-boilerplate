"use client"

import { isGuestPlaceholderEmail } from "@lib/util/guest-email"
import { ttIdentify, ttLines, ttSearch, ttTrack } from "./tiktok"

const isClient = typeof window !== "undefined"

// Meta Pixel rejects any currency that isn't an uppercase 3-letter ISO 4217
// code ("[Meta Pixel] - Invalid parameter format for currency"). Medusa
// stores/returns currency_code lowercase (e.g. "lkr"), and two call sites
// (CheckoutTracker's InitiateCheckout, PurchaseTracker's Purchase) were
// passing it straight through unnormalized — this is the root cause of that
// console warning. Normalizing centrally here means every current and future
// call site is covered, not just the ones a caller remembers to .toUpperCase().
const normalizeCurrency = (currency: string | undefined | null): string =>
  (currency || "LKR").toString().trim().toUpperCase()

// Packing lines are internal, not products.
const productLines = (items: any[] = []) => items.filter((i) => i?.metadata?.packing !== true)
const qtySum = (items: any[]) => items.reduce((n, i) => n + (Number(i.quantity) || 1), 0)
const metaContents = (items: any[]) =>
  items.map((i) => ({ id: i.variant_id || i.id, quantity: Number(i.quantity) || 1, item_price: Number(i.unit_price) || 0 }))

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID

// Sri Lankan numbers as Meta wants them: digits only, with country code 94.
const normalizePhone = (raw?: string | null): string | undefined => {
  const d = (raw || "").replace(/\D/g, "")
  if (!d) return undefined
  if (d.startsWith("94")) return d
  if (d.startsWith("0")) return "94" + d.slice(1)
  return d.length === 9 ? "94" + d : d
}
const clean = (v?: string | null) => (v || "").toString().trim().toLowerCase() || undefined

/**
 * Manual advanced matching: re-init the Pixel with what the customer typed
 * (email, phone, name, city, postcode). The Pixel hashes these in the browser
 * before sending. Called once the address is known (checkout, order page).
 */
export const setMetaUserData = (src: {
  email?: string | null
  phone?: string | null
  first_name?: string | null
  last_name?: string | null
  city?: string | null
  postal_code?: string | null
  country_code?: string | null
  customer_id?: string | null
}) => {
  if (!isClient) return
  ttIdentify({ email: src.email, phone: normalizePhone(src.phone), customer_id: src.customer_id })
  if (!window.fbq || !PIXEL_ID) return
  const data: Record<string, string> = {}
  const put = (k: string, v?: string) => { if (v) data[k] = v }
  put("em", isGuestPlaceholderEmail(src.email) ? undefined : clean(src.email))
  put("ph", normalizePhone(src.phone))
  put("fn", clean(src.first_name))
  put("ln", clean(src.last_name))
  put("ct", clean(src.city)?.replace(/[^a-z]/g, ""))
  put("zp", clean(src.postal_code)?.replace(/\s/g, ""))
  put("country", clean(src.country_code) || "lk")
  put("external_id", src.customer_id || undefined)
  if (!data.em && !data.ph) return
  window.fbq("init", PIXEL_ID, data)
}

/** Advanced-matching fields from a Medusa cart or order. */
export const userDataFrom = (o: any) => {
  const a = o?.shipping_address || o?.billing_address || {}
  return {
    email: o?.email,
    phone: a.phone || o?.billing_address?.phone,
    first_name: a.first_name,
    last_name: a.last_name,
    city: a.city,
    postal_code: a.postal_code,
    country_code: a.country_code,
    customer_id: o?.customer_id,
  }
}

/** Wait (up to timeoutMs) for the Pixel / gtag scripts so early events are not dropped. */
export const whenTrackersReady = (timeoutMs = 10000): Promise<boolean> =>
  new Promise((resolve) => {
    if (!isClient) return resolve(false)
    const start = Date.now()
    const tick = () => {
      if (window.fbq || window.gtag) {
        // give the other one a short grace period
        if ((window.fbq && window.gtag) || Date.now() - start > 2500) return resolve(true)
      }
      if (Date.now() - start > timeoutMs) return resolve(!!(window.fbq || window.gtag))
      setTimeout(tick, 200)
    }
    tick()
  })

export const trackViewItemList = (list: {
  listId: string
  listName: string
  currency: string
  items: { id: string; name: string; price: number }[]
}) => {
  if (!isClient) return

  if (window.gtag) {
    window.gtag("event", "view_item_list", {
      item_list_id: list.listId,
      item_list_name: list.listName,
      currency: normalizeCurrency(list.currency),
      items: list.items.map((item, index) => ({
        item_id: item.id,
        item_name: item.name,
        price: item.price,
        item_list_id: list.listId,
        item_list_name: list.listName,
        index,
      })),
    })
  }
}

export const trackSearch = (search: { query: string; resultCount: number }) => {
  if (!isClient) return
  ttSearch(search.query)

  if (window.fbq) {
    window.fbq("track", "Search", {
      search_string: search.query,
      content_type: "product",
    })
  }

  if (window.gtag) {
    window.gtag("event", "search", {
      search_term: search.query,
    })
  }
}

export const trackViewContent = (product: { id: string; name: string; price: number; currency: string }) => {
  if (!isClient) return
  ttTrack("ViewContent", { lines: [{ ...product, quantity: 1 }], value: product.price, currency: product.currency })

  if (window.fbq) {
    window.fbq("track", "ViewContent", {
      content_ids: [product.id],
      content_name: product.name,
      content_type: "product",
      value: product.price,
      currency: normalizeCurrency(product.currency),
    })
  }

  if (window.gtag) {
    window.gtag("event", "view_item", {
      currency: normalizeCurrency(product.currency),
      value: product.price,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          price: product.price,
          quantity: 1,
        },
      ],
    })
  }
}

export const trackAddToCart = (item: { id: string; name: string; price: number; quantity: number; currency: string }) => {
  if (!isClient) return
  ttTrack("AddToCart", { lines: [item], value: item.price * item.quantity, currency: item.currency })

  if (window.fbq) {
    window.fbq("track", "AddToCart", {
      content_ids: [item.id],
      content_name: item.name,
      content_type: "product",
      value: item.price * item.quantity,
      currency: normalizeCurrency(item.currency),
    })
  }

  if (window.gtag) {
    window.gtag("event", "add_to_cart", {
      currency: normalizeCurrency(item.currency),
      value: item.price * item.quantity,
      items: [
        {
          item_id: item.id,
          item_name: item.name,
          price: item.price,
          quantity: item.quantity,
        },
      ],
    })
  }
}

export const trackInitiateCheckout = (cart: { items: any[]; total: number; currency: string }) => {
  if (!isClient) return
  ttTrack("InitiateCheckout", { lines: ttLines(cart.items), value: cart.total, currency: cart.currency })
  const items = productLines(cart.items)
  const content_ids = items.map((i) => i.variant_id || i.id)

  if (window.fbq) {
    window.fbq("track", "InitiateCheckout", {
      content_ids,
      content_type: "product",
      value: cart.total,
      currency: normalizeCurrency(cart.currency),
      num_items: qtySum(items),
      contents: metaContents(items),
    })
  }

  if (window.gtag) {
    window.gtag("event", "begin_checkout", {
      currency: normalizeCurrency(cart.currency),
      value: cart.total,
      items: items.map((i) => ({
        item_id: i.variant_id || i.id,
        item_name: i.title,
        price: i.unit_price,
        quantity: i.quantity,
      })),
    })
  }
}

export const trackPurchase = (
  order: { id: string; total: number; currency: string; items: any[] },
  eventId: string
) => {
  if (!isClient) return
  // Same event id as the server copy, so TikTok counts the order once.
  ttTrack("Purchase", { lines: ttLines(order.items), value: order.total, currency: order.currency, eventId })
  const items = productLines(order.items)
  const content_ids = items.map((i) => i.variant_id || i.id)

  if (window.fbq) {
    window.fbq(
      "track",
      "Purchase",
      {
        content_ids,
        content_type: "product",
        value: order.total,
        currency: normalizeCurrency(order.currency),
        num_items: qtySum(items),
        contents: metaContents(items),
      },
      { eventID: eventId }
    )
  }

  if (window.gtag) {
    window.gtag("event", "purchase", {
      transaction_id: order.id,
      value: order.total,
      currency: normalizeCurrency(order.currency),
      shipping: (order as any).shipping_total,
      coupon: (order as any).coupon,
      items: items.map((i) => ({
        item_id: i.variant_id || i.id,
        item_name: i.title,
        price: i.unit_price,
        quantity: i.quantity,
      })),
    })
  }
}

// GA4 standard ecommerce event — fired when the customer's shipping method
// is set. Previously never implemented at all, which is why GA4's checkout
// funnel exploration showed 0% for this step even though purchases were
// happening: a funnel requires each named step to fire in session order, and
// this step simply never existed to advance through.
export const trackAddShippingInfo = (cart: {
  items: any[]
  total: number
  currency: string
  shippingTier?: string
}) => {
  if (!isClient) return

  if (window.gtag) {
    window.gtag("event", "add_shipping_info", {
      currency: normalizeCurrency(cart.currency),
      value: cart.total,
      shipping_tier: cart.shippingTier,
      items: cart.items.map((i) => ({
        item_id: i.variant_id || i.id,
        item_name: i.title,
        price: i.unit_price,
        quantity: i.quantity,
      })),
    })
  }
}

// GA4 standard ecommerce event, plus Meta's matching standard "AddPaymentInfo"
// pixel event — fired when a payment method/session is selected. Meta had no
// signal here at all beyond InitiateCheckout and Purchase (a "thin" funnel for
// ad delivery); this fills that gap on the client side.
export const trackAddPaymentInfo = (cart: {
  items: any[]
  total: number
  currency: string
  paymentType?: string
}) => {
  if (!isClient) return
  ttTrack("AddPaymentInfo", { lines: ttLines(cart.items), value: cart.total, currency: cart.currency })

  const content_ids = cart.items.map((i) => i.variant_id || i.id)

  if (window.fbq) {
    window.fbq("track", "AddPaymentInfo", {
      content_ids,
      content_type: "product",
      value: cart.total,
      currency: normalizeCurrency(cart.currency),
    })
  }

  if (window.gtag) {
    window.gtag("event", "add_payment_info", {
      currency: normalizeCurrency(cart.currency),
      value: cart.total,
      payment_type: cart.paymentType,
      items: cart.items.map((i) => ({
        item_id: i.variant_id || i.id,
        item_name: i.title,
        price: i.unit_price,
        quantity: i.quantity,
      })),
    })
  }
}
