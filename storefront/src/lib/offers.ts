/**
 * Payment offers the ads promise, shown on the site so shoppers who clicked
 * an offer ad see it again at product, cart and payment.
 *
 * Both offers are run by the partner, not by a Cardle promo code:
 *  - Mintpay takes the 20% off in its own payment screen.
 *  - The bank applies the card discount when the shopper pays.
 * So Cardle's cart total stays full price; the copy says who applies it.
 *
 * Each offer hides itself after its end date. Override the text without a
 * code change with NEXT_PUBLIC_OFFER_MINTPAY_TEXT / NEXT_PUBLIC_OFFER_CARD_TEXT
 * (set to "off" to hide one).
 */

export type PaymentOffer = {
  key: "mintpay" | "card"
  badge: string
  text: string
  short: string
  startsAt: string
  endsAt: string
}

const OFFERS: PaymentOffer[] = [
  {
    key: "mintpay",
    badge: "20% off",
    text: "Flat 20% off with Mintpay until 31 Dec. Mintpay takes it off when you pay.",
    short: "Flat 20% off with Mintpay",
    startsAt: "2026-12-13T00:00:00+05:30",
    endsAt: "2026-12-31T23:59:59+05:30",
  },
  {
    key: "card",
    badge: "Up to 25% off",
    text: "Up to 25% off with selected bank cards, 13 to 31 Dec. Your bank applies it when you pay. Bank terms apply.",
    short: "Up to 25% off with selected bank cards",
    startsAt: "2026-12-13T00:00:00+05:30",
    endsAt: "2026-12-31T23:59:59+05:30",
  },
]

const ENV_TEXT: Record<PaymentOffer["key"], string | undefined> = {
  mintpay: process.env.NEXT_PUBLIC_OFFER_MINTPAY_TEXT,
  card: process.env.NEXT_PUBLIC_OFFER_CARD_TEXT,
}

const isLive = (o: PaymentOffer, now = Date.now()) =>
  now >= Date.parse(o.startsAt) && now <= Date.parse(o.endsAt)

export const getOffer = (key: PaymentOffer["key"]): PaymentOffer | null => {
  const env = ENV_TEXT[key]?.trim()
  if (env?.toLowerCase() === "off") return null
  const o = OFFERS.find((x) => x.key === key)
  if (!o || !isLive(o)) return null
  return env ? { ...o, text: env } : o
}

/** Offer for a Medusa payment provider id (pp_mintpay_*, pp_onepay_* card). */
export const getPaymentOffer = (providerId?: string | null): PaymentOffer | null => {
  if (!providerId) return null
  if (providerId.startsWith("pp_mintpay")) return getOffer("mintpay")
  if (providerId.startsWith("pp_onepay") || providerId.startsWith("pp_stripe_")) return getOffer("card")
  return null
}

export const liveOffers = (): PaymentOffer[] =>
  (["mintpay", "card"] as const).map(getOffer).filter(Boolean) as PaymentOffer[]
