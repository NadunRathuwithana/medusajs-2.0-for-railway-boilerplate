import { HttpTypes } from "@medusajs/types"
import { getCheapestVariant, getPricesForVariant } from "@lib/util/get-product-price"

export const SITE_URL = "https://cardle.lk"
export const REGION_URL = `${SITE_URL}/lk`
export const ORG_ID = `${SITE_URL}/#organization`

// Keyword-led titles/descriptions for the main category landing pages.
// These only feed <title>, meta description and OG tags (nothing visible).
// Anything not listed falls back to the category name + admin description.
export const CATEGORY_SEO: Record<
  string,
  { title: string; description: string; noun: string }
> = {
  "tote-bags": {
    title: "Tote Bags in Sri Lanka | Handmade Canvas Totes – Cardle",
    description:
      "Shop handmade tote bags in Sri Lanka. Cotton canvas, corduroy and bouclé totes for work, uni and everyday carry. Island-wide delivery, cash on delivery.",
    noun: "Tote Bag",
  },
  "duffel-bags": {
    title: "Duffel Bags in Sri Lanka | Canvas Travel & Gym Bags – Cardle",
    description:
      "Handmade cotton canvas duffel bags in Sri Lanka for weekend trips, travel and the gym. Strong zips, reinforced handles, island-wide delivery.",
    noun: "Duffel Bag",
  },
  "crossbody-bags": {
    title: "Crossbody Bags in Sri Lanka | Canvas Sling Bags – Cardle",
    description:
      "Handmade canvas crossbody bags in Sri Lanka. Hands-free sling bags with an adjustable strap for daily errands and travel. Island-wide delivery.",
    noun: "Crossbody Bag",
  },
}

const text = (p: HttpTypes.StoreProduct) =>
  `${p.title || ""} ${p.subtitle || ""} ${p.material || ""}`.toLowerCase()

/** Primary category of a product (first assigned one), if loaded. */
export function primaryCategory(p: HttpTypes.StoreProduct) {
  return (p.categories || [])[0] as HttpTypes.StoreProductCategory | undefined
}

/**
 * What the bag actually is, e.g. "Canvas Duffel Bag" or "Corduroy Tote Bag".
 * Derived from the product's category and its own title/subtitle/material, so
 * a duffel is never described as a tote and a bouclé tote never as canvas.
 */
export function productTypeLabel(p: HttpTypes.StoreProduct): string {
  const cat = primaryCategory(p)?.handle
  const t = text(p)
  let noun = (cat && CATEGORY_SEO[cat]?.noun) || ""
  if (!noun) {
    if (/duffel|duffle|weekender/.test(t)) noun = "Duffel Bag"
    else if (/crossbody|sling/.test(t) && !/tote/.test(t)) noun = "Crossbody Bag"
    else noun = "Tote Bag"
  }
  let fabric = "Canvas"
  if (/boucl/.test(t)) fabric = "Bouclé"
  else if (/corduroy|fleece|ribbed/.test(t)) fabric = "Corduroy"
  return `${fabric} ${noun}`
}

/** Cheapest sellable price, formatted like "LKR 4,990". */
export function productFromPrice(p: HttpTypes.StoreProduct): string | null {
  const info = getPricesForVariant(getCheapestVariant(p))
  if (!info) return null
  const amount = Math.round(info.calculated_price_number)
  return `${info.currency_code.toUpperCase()} ${amount.toLocaleString("en-US")}`
}

// Cuts at the last whitespace before the limit so text never ends mid-word.
export function truncateAtWordBoundary(input: string, maxLength: number): string {
  const s = input.replace(/\s+/g, " ").trim()
  if (s.length <= maxLength) return s
  const sliced = s.slice(0, maxLength)
  const lastSpace = sliced.lastIndexOf(" ")
  return (lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced).replace(/[,.;:–-]+$/, "").trimEnd() + "…"
}

export function productSeoTitle(p: HttpTypes.StoreProduct): string {
  const label = productTypeLabel(p)
  const full = `${p.title} – ${label} | Cardle Sri Lanka`
  return full.length <= 62 ? full : `${p.title} – ${label} | Cardle`
}

export function productSeoDescription(p: HttpTypes.StoreProduct): string {
  const label = productTypeLabel(p).toLowerCase()
  const price = productFromPrice(p)
  const tail = `Handmade ${label} from Sri Lanka${price ? `, ${price}` : ""}. Island-wide delivery.`
  const base = (p.subtitle || p.description || "").trim()
  if (!base) return `Shop the ${p.title}. ${tail}`
  const room = 158 - tail.length - 1
  const lead = truncateAtWordBoundary(base, Math.max(room, 40)).replace(/[.…]?$/, (m) => (m === "…" ? "…" : "."))
  return `${lead} ${tail}`
}

export function jsonLdScript(schema: unknown) {
  return { __html: JSON.stringify(schema).replace(/</g, "\\u003c") }
}
