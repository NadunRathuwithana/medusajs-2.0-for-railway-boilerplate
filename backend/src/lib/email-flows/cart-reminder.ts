import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createPromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { cartReminderEmail, ReminderItem } from "./html"
import { isUnsubscribed } from "./contacts"
import { sendEmail } from "./send"
import { firstName, newCode, realEmail, soldOutVariants, unsubscribeHeaders, unsubscribeUrl } from "./shared"

/**
 * Cart reminder: 24 hours after the last bag was added, carts that never
 * became an order get one email with a single-use code for 10% off the full
 * price (not on top of the sale price), valid 48 hours.
 */

const STORE = (process.env.STORE_URL || "https://cardle.lk").replace(/\/$/, "")
const CODE_HOURS = 48
const MIN_SAVING = 100 // LKR; below this the email goes out without a code

const colombo = (d: Date) =>
  d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Colombo" })

type CartRow = { id: string; email: string; created_at: Date; metadata: any; first_name: string | null }

/** Carts due a reminder now. */
export async function findDueCarts(container: MedusaContainer, limit = 20): Promise<CartRow[]> {
  const knex: any = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const rows = await knex.raw(
    `select c.id, c.email, c.created_at, c.metadata, a.first_name
       from cart c
       join cart_line_item li on li.cart_id = c.id and li.deleted_at is null
       left join cart_address a on a.id = c.shipping_address_id
      where c.deleted_at is null and c.completed_at is null
        and c.currency_code = 'lkr'
        and c.email is not null
        and coalesce(c.metadata->>'cart_reminder_sent_at', '') = ''
        and coalesce(c.metadata->>'cart_reminder_skipped', '') = ''
        and c.updated_at <= now() - interval '6 hours'
      group by c.id, a.first_name
     having max(li.created_at) <= now() - interval '24 hours'
        and max(li.created_at) > now() - interval '72 hours'
      order by max(li.created_at) asc
      limit ?`,
    [limit * 3]
  )
  return (rows.rows as CartRow[]).filter((r) => realEmail(r.email)).slice(0, limit)
}

async function markCart(container: MedusaContainer, cart: { id: string; metadata: any }, patch: Record<string, unknown>) {
  const cartModule: any = container.resolve(Modules.CART)
  await cartModule.updateCarts([{ id: cart.id, metadata: { ...(cart.metadata || {}), ...patch } }])
}

/**
 * Builds and sends the reminder for one cart.
 * `to` overrides the recipient (tests); a test never marks the cart.
 */
export async function remindCart(
  container: MedusaContainer,
  cartId: string,
  opts: { to?: string; test?: boolean } = {}
): Promise<{ status: string; code?: string; saving?: number; to?: string }> {
  const knex: any = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  const cart = (
    await knex.raw(
      `select c.id, c.email, c.created_at, c.metadata, c.completed_at, a.first_name
         from cart c left join cart_address a on a.id = c.shipping_address_id where c.id = ?`,
      [cartId]
    )
  ).rows[0]
  if (!cart) return { status: "no_cart" }
  if (cart.completed_at) return { status: "completed" }

  if (!opts.test) {
    if (await isUnsubscribed(cart.email)) {
      await markCart(container, cart, { cart_reminder_skipped: "unsubscribed" })
      return { status: "skipped_unsubscribed" }
    }
    // Bought since with another cart, or already reminded this week: skip quietly.
    const ordered = (
      await knex.raw(`select 1 from "order" where lower(email) = lower(?) and created_at > ? and canceled_at is null limit 1`, [
        cart.email,
        cart.created_at,
      ])
    ).rows.length
    if (ordered) {
      await markCart(container, cart, { cart_reminder_skipped: "ordered" })
      return { status: "skipped_ordered" }
    }
    const recent = (
      await knex.raw(
        `select 1 from cart where lower(email) = lower(?) and id <> ? and (metadata->>'cart_reminder_sent_at')::timestamptz > now() - interval '7 days' limit 1`,
        [cart.email, cart.id]
      )
    ).rows.length
    if (recent) {
      await markCart(container, cart, { cart_reminder_skipped: "reminded_this_week" })
      return { status: "skipped_recent" }
    }
  }

  const lines = (
    await knex.raw(
      `select variant_id, product_title, title, variant_title, quantity, unit_price, compare_at_unit_price, thumbnail, metadata
         from cart_line_item where cart_id = ? and deleted_at is null order by created_at`,
      [cartId]
    )
  ).rows as any[]
  // Never remind someone about a bag they can no longer buy, or one that was deleted.
  const soldOut = await soldOutVariants(container)
  const live = new Set(
    (await knex.raw(`select v.id from product_variant v join product p on p.id = v.product_id where v.deleted_at is null and p.deleted_at is null and p.status = 'published'`)).rows.map((r: any) => r.id)
  )
  const inCart = lines.filter((l: any) => !l?.metadata?.packing)
  const bags = inCart.filter((l: any) => live.has(l.variant_id) && !soldOut.has(l.variant_id))
  if (!inCart.length) return { status: "empty" }
  if (!bags.length) {
    if (!opts.test) await markCart(container, cart, { cart_reminder_skipped: "sold_out" })
    return { status: "skipped_sold_out" }
  }

  let subtotal = 0
  let saving = 0
  const items: ReminderItem[] = bags.map((l) => {
    const qty = Number(l.quantity) || 1
    const unit = Number(l.unit_price) || 0
    const full = Math.max(Number(l.compare_at_unit_price) || 0, unit)
    subtotal += unit * qty
    // 10% off the FULL price, replacing (not stacking on) the sale price.
    saving += Math.max(0, unit - Math.round(full * 0.9)) * qty
    return {
      title: l.product_title || l.title,
      variant: l.variant_title && !/default/i.test(l.variant_title) ? l.variant_title : null,
      quantity: qty,
      total: unit * qty,
      full: full * qty,
      thumbnail: l.thumbnail,
    }
  })
  saving = Math.round(saving)

  let code: string | null = null
  let ends: Date | null = null
  if (saving >= MIN_SAVING) {
    code = newCode("BACK")
    ends = new Date(Date.now() + CODE_HOURS * 3600_000)
    await createPromotionsWorkflow(container).run({
      input: {
        promotionsData: [
          {
            code,
            type: "standard",
            status: "active",
            is_automatic: false,
            limit: 1,
            application_method: { type: "fixed", target_type: "order", allocation: "across", value: saving, currency_code: "lkr" },
            campaign: {
              name: `Cart reminder ${code}`,
              campaign_identifier: code,
              starts_at: new Date(),
              ends_at: ends,
            },
          } as any,
        ],
      },
    })
  }

  const qs = new URLSearchParams({ c: cart.id, utm_source: "email", utm_medium: "cart_reminder", utm_content: "button" })
  if (code) qs.set("code", code)
  const to = opts.to || cart.email
  const unsubscribe = unsubscribeUrl(to)
  const email = cartReminderEmail({
    firstName: firstName(cart.first_name),
    items,
    subtotal,
    saving: code ? saving : 0,
    code,
    endsLabel: ends ? colombo(ends) : null,
    recoverUrl: `${STORE}/api/cart/recover?${qs.toString()}`,
    unsubscribe,
  })

  await sendEmail({
    to,
    subject: opts.test ? `[Test] ${email.subject}` : email.subject,
    html: email.html,
    tag: "cart_reminder",
    headers: unsubscribeHeaders(unsubscribe),
  })
  if (!opts.test) {
    await markCart(container, cart, { cart_reminder_sent_at: new Date().toISOString(), cart_reminder_code: code })
  }
  logger.info(`[cart-reminder] sent for ${cart.id}${code ? ` with ${code} (LKR ${saving})` : " without code"}${opts.test ? " (test)" : ""}`)
  return { status: "sent", code: code ?? undefined, saving, to }
}

export async function runCartReminders(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const due = await findDueCarts(container)
  for (const c of due) {
    try {
      await remindCart(container, c.id)
    } catch (e: any) {
      logger.error(`[cart-reminder] ${c.id}: ${e?.message || e}`)
    }
  }
  return due.length
}
