import crypto from "crypto"
import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, QueryContext } from "@medusajs/framework/utils"
import { isGuestPlaceholderEmail } from "../guest-email"
import type { EmailProduct } from "./html"

const skipList = () =>
  (process.env.CART_REMINDER_SKIP_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)

/** A customer address we may write to: not a guest placeholder, not ours, not on the skip list. */
export const realEmail = (e?: string | null) => {
  const x = (e || "").trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)) return false
  if (isGuestPlaceholderEmail(x)) return false
  if (x.endsWith("@example.com") || x.endsWith("@cardle.lk") || x.endsWith("@test.com")) return false
  return !skipList().includes(x)
}

export const firstName = (s?: string | null) => {
  const x = String(s || "").trim().split(/\s+/)[0]
  if (!x || x.length < 2 || x.length > 20 || /customer|guest/i.test(x)) return null
  return x === x.toUpperCase() || x === x.toLowerCase() ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : x
}

export function newCode(prefix: string) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let s = ""
  for (let i = 0; i < 6; i++) s += abc[crypto.randomInt(abc.length)]
  return `${prefix}-${s}`
}

// --- unsubscribe links: signed, so nobody can unsubscribe someone else ---
const sign = (email: string) => {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error("JWT_SECRET is not set")
  return crypto.createHmac("sha256", secret).update(`unsubscribe:${email}`).digest("hex").slice(0, 32)
}
export const validUnsubscribe = (email: string, token: string) => {
  const a = Buffer.from(sign(email.toLowerCase()))
  const b = Buffer.from(String(token))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
export const unsubscribeUrl = (email: string) => {
  const e = email.trim().toLowerCase()
  const base = (process.env.BACKEND_PUBLIC_URL || "https://api.cardle.lk").replace(/\/$/, "")
  return `${base}/email/unsubscribe?${new URLSearchParams({ e, t: sign(e) })}`
}
export const unsubscribeHeaders = (url: string) => ({
  "List-Unsubscribe": `<${url}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
})

export type ShopProduct = EmailProduct & { id: string; subtitle: string | null; created_at: string }

/** Variants that can't be bought: stock is tracked, no backorder, nothing left. */
export async function soldOutVariants(container: MedusaContainer): Promise<Set<string>> {
  const knex: any = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const out = await knex.raw(
    `select v.id from product_variant v
       join product_variant_inventory_item vi on vi.variant_id = v.id and vi.deleted_at is null
       join inventory_level il on il.inventory_item_id = vi.inventory_item_id and il.deleted_at is null
      where v.deleted_at is null and v.manage_inventory and not v.allow_backorder
      group by v.id having sum(il.stocked_quantity - il.reserved_quantity) <= 0`
  )
  return new Set(out.rows.map((r: any) => r.id))
}

/** Published bags that can be bought now, with the lowest live price, keyed by product id. */
export async function shopProducts(container: MedusaContainer): Promise<Map<string, ShopProduct>> {
  const query: any = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: regions } = await query.graph({ entity: "region", fields: ["id", "currency_code"], filters: { currency_code: "lkr" } })
  const regionId = regions[0]?.id
  if (!regionId) throw new Error("No LKR region")
  const { data: all } = await query.graph({
    entity: "product",
    fields: ["id", "title", "subtitle", "handle", "thumbnail", "created_at", "status", "metadata", "variants.id", "variants.calculated_price.*"],
    filters: { status: "published" },
    context: { variants: { calculated_price: QueryContext({ region_id: regionId, currency_code: "lkr" }) } },
  })
  const soldOut = await soldOutVariants(container)
  const shop = new Map<string, ShopProduct>()
  for (const x of all as any[]) {
    if (x?.metadata?.internal || x?.handle === "internal-packing") continue
    const prices = (x.variants || [])
      .filter((v: any) => !soldOut.has(v.id))
      .map((v: any) => v?.calculated_price)
      .filter((c: any) => c?.calculated_amount != null)
    if (!prices.length) continue
    const lo = prices.reduce((a: any, b: any) => (Number(b.calculated_amount) < Number(a.calculated_amount) ? b : a))
    shop.set(x.id, {
      id: x.id,
      title: x.title,
      subtitle: x.subtitle || null,
      handle: x.handle,
      thumbnail: x.thumbnail,
      created_at: x.created_at,
      price: Number(lo.calculated_amount),
      original: Number(lo.original_amount ?? lo.calculated_amount),
    })
  }
  return shop
}

export const byHandle = (shop: Map<string, ShopProduct>, handles: string[]) =>
  handles.map((h) => [...shop.values()].find((x) => x.handle === h)).filter(Boolean) as ShopProduct[]
