import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { syncWeekly } from "./contacts"
import { weeklyEmail } from "./html"
import { sendBroadcast, sendEmail } from "./send"
import { realEmail, shopProducts, ShopProduct } from "./shared"

/**
 * Weekly email: the 5 bags sold most in the last 7 days (topped up from
 * longer windows when a week is quiet) and the 2 newest bags.
 */

async function topSold(knex: any, days: number, limit: number): Promise<string[]> {
  const rows = await knex("order_item as oi")
    .join("order_line_item as oli", "oli.id", "oi.item_id")
    .join("order as o", "o.id", "oi.order_id")
    .whereNull("o.canceled_at")
    .whereNull("o.deleted_at")
    .where("o.created_at", ">", new Date(Date.now() - days * 24 * 3600_000))
    .whereNull("oi.deleted_at")
    .whereNull("oli.deleted_at")
    .whereNotNull("oli.product_id")
    .whereRaw("coalesce(oli.metadata->>'packing', '') = ''")
    .groupBy("oli.product_id")
    .select("oli.product_id")
    .sum("oi.quantity as sold")
    .orderBy("sold", "desc")
    .limit(limit)
  return rows.map((r: any) => r.product_id)
}

export async function buildWeekly(container: MedusaContainer) {
  const knex: any = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const shop = await shopProducts(container)

  const ids: string[] = []
  for (const [days, n] of [[7, 20], [30, 20], [365, 40]] as const) {
    for (const id of await topSold(knex, days, n)) {
      if (ids.length < 5 && shop.has(id) && !ids.includes(id)) ids.push(id)
    }
    if (ids.length >= 5) break
  }
  if (!ids.length) throw new Error("No bags to show")
  const latest = [...shop.values()]
    .filter((x) => !ids.includes(x.id))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 2)
  return weeklyEmail({ trending: ids.map((id) => shop.get(id) as ShopProduct), latest })
}

/** Who gets the weekly email: customers of the last 90 days, and everyone who signed up. */
export async function weeklyPeople(container: MedusaContainer) {
  const knex: any = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const days = Number(process.env.WEEKLY_CUSTOMER_DAYS) || 90
  const { rows } = await knex.raw(
    `select lower(email) as email, max(first_name) as first_name from (
       select o.email, a.first_name from "order" o left join order_address a on a.id = o.shipping_address_id
        where o.canceled_at is null and o.deleted_at is null and o.created_at > now() - (? * interval '1 day')
       union all
       select c.email, c.first_name from customer c where c.deleted_at is null and c.metadata->>'signup_at' is not null
     ) x where email is not null group by 1`,
    [days]
  )
  return (rows as { email: string; first_name: string | null }[]).filter((r) => realEmail(r.email))
}

/**
 * Broadcasts when WEEKLY_EMAIL_ENABLED=true; otherwise sends a draft to
 * hello@cardle.lk so nothing goes to customers.
 */
export async function runWeekly(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const email = await buildWeekly(container)
  if (process.env.WEEKLY_EMAIL_ENABLED === "true" && process.env.RESEND_BROADCAST_API_KEY) {
    const list = await syncWeekly(await weeklyPeople(container))
    logger.info(`[weekly-email] list ${list.size}, added ${list.added}, failed ${list.failed}`)
    const id = await sendBroadcast({ segmentId: list.id, subject: email.subject, html: email.html, name: `Weekly ${new Date().toISOString().slice(0, 10)}` })
    logger.info(`[weekly-email] broadcast ${id} sent: ${email.subject}`)
    return { status: "broadcast", id }
  }
  await sendEmail({
    to: "hello@cardle.lk",
    from: "Cardle <news@cardle.lk>",
    subject: `[Draft, not sent to customers] ${email.subject}`,
    html: email.html.replace("{{{RESEND_UNSUBSCRIBE_URL}}}", "https://cardle.lk"),
    tag: "weekly_draft",
  })
  logger.info(`[weekly-email] draft sent to hello@cardle.lk (broadcast not enabled)`)
  return { status: "draft" }
}
