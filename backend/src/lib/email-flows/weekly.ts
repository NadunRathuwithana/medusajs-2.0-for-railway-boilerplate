import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, QueryContext } from "@medusajs/framework/utils"
import { weeklyEmail, WeeklyProduct } from "./html"
import { sendBroadcast, sendEmail } from "./send"

/**
 * Weekly email: the 4 bags sold most in the last 7 days (topped up from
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

export async function buildWeekly(container: MedusaContainer, now = new Date()) {
  const knex: any = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data: regions } = await query.graph({ entity: "region", fields: ["id", "currency_code"], filters: { currency_code: "lkr" } as any })
  const regionId = regions[0]?.id
  if (!regionId) throw new Error("No LKR region")

  // Shoppable bags only: published, not the internal packing product.
  const { data: all } = await query.graph({
    entity: "product",
    fields: ["id", "title", "handle", "thumbnail", "created_at", "status", "metadata", "variants.calculated_price.*"],
    filters: { status: "published" } as any,
    context: { variants: { calculated_price: QueryContext({ region_id: regionId, currency_code: "lkr" }) } },
  })
  const shop = new Map<string, any>()
  for (const p of all as any[]) {
    if (p?.metadata?.internal || p?.handle === "internal-packing") continue
    const prices = (p.variants || []).map((v: any) => v?.calculated_price).filter((c: any) => c?.calculated_amount != null)
    if (!prices.length) continue
    const lo = prices.reduce((a: any, b: any) => (Number(b.calculated_amount) < Number(a.calculated_amount) ? b : a))
    shop.set(p.id, {
      id: p.id,
      title: p.title,
      handle: p.handle,
      thumbnail: p.thumbnail,
      created_at: p.created_at,
      price: Number(lo.calculated_amount),
      original: Number(lo.original_amount ?? lo.calculated_amount),
    })
  }

  const trendingIds: string[] = []
  for (const [days, n] of [[7, 20], [30, 20], [365, 40]] as const) {
    for (const id of await topSold(knex, days, n)) {
      if (trendingIds.length < 4 && shop.has(id) && !trendingIds.includes(id)) trendingIds.push(id)
    }
    if (trendingIds.length >= 4) break
  }
  const latest = [...shop.values()]
    .filter((p) => !trendingIds.includes(p.id))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 2)

  const toCard = (p: any): WeeklyProduct => ({ title: p.title, handle: p.handle, thumbnail: p.thumbnail, price: p.price, original: p.original })
  const dateLabel = now.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Colombo" })
  return weeklyEmail({ trending: trendingIds.map((id) => toCard(shop.get(id))), latest: latest.map(toCard), dateLabel, now })
}

/**
 * Broadcasts to all contacts when WEEKLY_EMAIL_ENABLED=true and the full-access
 * key is set; otherwise sends a draft to hello@cardle.lk so nothing is lost.
 */
export async function runWeekly(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const email = await buildWeekly(container)
  const name = `Weekly ${new Date().toISOString().slice(0, 10)}`
  if (process.env.WEEKLY_EMAIL_ENABLED === "true" && process.env.RESEND_BROADCAST_API_KEY) {
    const id = await sendBroadcast({ subject: email.subject, html: email.html, name })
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
