import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { isUnsubscribed } from "./contacts"
import { careEmail, nextBagEmail } from "./html"
import { sendEmail } from "./send"
import { byHandle, firstName, realEmail, shopProducts, unsubscribeHeaders, unsubscribeUrl } from "./shared"

/**
 * After an order: care tips 3 days after delivery, and one "next bag" email
 * 30 days after delivery if they haven't ordered again. Delivery dates come
 * from Cardle Ops (Trans Express tracking); returned orders are left out.
 * The windows are short on purpose: switching a flow on never emails a backlog.
 */
type Delivered = { medusaOrderId: string; deliveredAt: string }
export type Kind = "care" | "next"
const WINDOW: Record<Kind, [number, number]> = { care: [3, 6], next: [30, 33] }
const FIELD: Record<Kind, string> = { care: "care_email_at", next: "next_bag_email_at" }

export async function deliveredBetween(fromDays: number, toDays: number): Promise<Delivered[]> {
  const hook = process.env.CARDLE_OPS_WEBHOOK_URL
  const secret = process.env.CARDLE_OPS_WEBHOOK_SECRET
  if (!hook || !secret) throw new Error("Cardle Ops is not configured")
  const day = 24 * 3600_000
  const q = new URLSearchParams({ from: new Date(Date.now() - toDays * day).toISOString(), to: new Date(Date.now() - fromDays * day).toISOString() })
  const r = await fetch(`${new URL(hook).origin}/api/email/delivered?${q}`, { headers: { "x-webhook-secret": secret }, signal: AbortSignal.timeout(15_000) })
  if (!r.ok) throw new Error(`Cardle Ops delivered list: HTTP ${r.status}`)
  return ((await r.json()) as any)?.orders ?? []
}

export async function sendAfterOrder(container: MedusaContainer, kind: Kind, to: string, name: string | null, boughtHandles: string[], test = false) {
  const url = unsubscribeUrl(to)
  let mail
  if (kind === "care") mail = careEmail({ firstName: name, unsubscribe: url })
  else {
    const shop = await shopProducts(container)
    const fresh = (h: string[]) => byHandle(shop, h).filter((x) => !boughtHandles.includes(x.handle))
    const pick = fresh(["cardle-shift", "the-division-tote", "ridge-tote", "journey-tote"])[0]
    if (!pick) return false
    const others = fresh(["the-division-tote", "ridge-tote", "journey-tote", "anchor-tote"]).filter((x) => x.handle !== pick.handle).slice(0, 2)
    const knex: any = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
    const tag = (await knex.raw(`select min(price) as price from addon where deleted_at is null and is_active and name ilike '%keytag%'`)).rows[0]
    mail = nextBagEmail({ firstName: name, pick, others, keytagPrice: Number(tag?.price) || 840, unsubscribe: url })
  }
  await sendEmail({ to, subject: (test ? "[Test] " : "") + mail.subject, html: mail.html, tag: kind === "care" ? "after_delivery" : "next_bag", headers: unsubscribeHeaders(url) })
  return true
}

export async function runAfterOrder(container: MedusaContainer, kind: Kind) {
  const knex: any = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const orders: any = container.resolve(Modules.ORDER)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const list = await deliveredBetween(...WINDOW[kind])
  const done = new Set<string>()
  let sent = 0
  for (const d of list) {
    try {
      const o = (
        await knex.raw(
          `select o.id, o.email, o.metadata, o.created_at, a.first_name from "order" o left join order_address a on a.id = o.shipping_address_id
            where o.id = ? and o.canceled_at is null and o.deleted_at is null`,
          [d.medusaOrderId]
        )
      ).rows[0]
      if (!o || o.metadata?.[FIELD[kind]] || !realEmail(o.email)) continue
      const email = o.email.toLowerCase()
      let skip = done.has(email) || (await isUnsubscribed(email))
      if (!skip) {
        // Same person, another order: one care email a month, one next-bag email every 3 months.
        const recent = await knex.raw(`select 1 from "order" where lower(email) = ? and id <> ? and metadata->>'${FIELD[kind]}' ~ '^20' and (metadata->>'${FIELD[kind]}')::timestamptz > now() - (? * interval '1 day') limit 1`, [email, o.id, kind === "care" ? 30 : 90])
        skip = recent.rows.length > 0
      }
      if (!skip && kind === "next") {
        const later = await knex.raw(`select 1 from "order" where lower(email) = ? and created_at > ? and canceled_at is null and deleted_at is null limit 1`, [email, o.created_at])
        skip = later.rows.length > 0
      }
      await orders.updateOrders(o.id, { metadata: { ...(o.metadata || {}), [FIELD[kind]]: skip ? "skipped" : new Date().toISOString() } })
      if (skip) continue
      done.add(email)
      const bought = (
        await knex.raw(`select distinct oli.product_handle h from order_item oi join order_line_item oli on oli.id = oi.item_id join "order" o on o.id = oi.order_id where lower(o.email) = ?`, [email])
      ).rows.map((r: any) => r.h)
      if (await sendAfterOrder(container, kind, email, firstName(o.first_name), bought)) sent++
    } catch (e: any) {
      logger.error(`[after-order ${kind}] ${d.medusaOrderId}: ${e?.message || e}`)
    }
  }
  return sent
}
