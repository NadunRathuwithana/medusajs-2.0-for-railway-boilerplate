import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createPromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { addToWeekly, isUnsubscribed, setUnsubscribed } from "./contacts"
import { findBagEmail, FIND_HANDLES, welcomeEmail } from "./html"
import { sendEmail } from "./send"
import { byHandle, firstName, newCode, realEmail, shopProducts, unsubscribeHeaders, unsubscribeUrl } from "./shared"

/**
 * Signup flow (popup or new account): a welcome email with a personal,
 * single-use code, then "find your bag" 3 days later if they haven't ordered.
 * The code takes a percentage off the bags as priced in the cart; delivery is
 * never discounted. State lives in the customer's metadata.
 */
export const SIGNUP_PERCENT = Number(process.env.SIGNUP_CODE_PERCENT) || 10
const CODE_DAYS = 7
const FAVOURITES = ["journey-tote", "sierra-tote", "horizon-tote", "cardle-shift", "ridge-tote", "anchor-tote"]
export const signupEnabled = () => process.env.EMAIL_SIGNUP_ENABLED === "true"

async function createCode(container: MedusaContainer) {
  const code = newCode("HELLO")
  const ends = new Date(Date.now() + CODE_DAYS * 24 * 3600_000)
  await createPromotionsWorkflow(container).run({
    input: {
      promotionsData: [
        {
          code,
          type: "standard",
          status: "active",
          is_automatic: false,
          limit: 1,
          application_method: { type: "percentage", target_type: "order", allocation: "across", value: SIGNUP_PERCENT },
          campaign: { name: `Signup ${code}`, campaign_identifier: code, starts_at: new Date(), ends_at: ends },
        } as any,
      ],
    },
  })
  return { code, ends }
}

const hasOrdered = async (knex: any, email: string) =>
  (await knex.raw(`select 1 from "order" where lower(email) = lower(?) and canceled_at is null and deleted_at is null limit 1`, [email])).rows.length > 0

export async function sendWelcome(container: MedusaContainer, to: string, name: string | null, code: string, test = false) {
  const url = unsubscribeUrl(to)
  const shop = await shopProducts(container)
  const mail = welcomeEmail({ firstName: name, code, percent: SIGNUP_PERCENT, days: CODE_DAYS, favourites: byHandle(shop, FAVOURITES).slice(0, 4), unsubscribe: url })
  await sendEmail({ to, subject: (test ? "[Test] " : "") + mail.subject, html: mail.html, tag: "welcome", headers: unsubscribeHeaders(url) })
}

/** One code per person, ever; existing customers just join the weekly list. */
export async function signup(container: MedusaContainer, input: { email: string; name?: string | null; source: "popup" | "account" }) {
  const email = input.email.trim().toLowerCase()
  if (!realEmail(email)) return { status: "invalid" }
  const knex: any = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const customers: any = container.resolve(Modules.CUSTOMER)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  const found: any[] = await customers.listCustomers({ email })
  const already = found.some((c) => c?.metadata?.signup_at)
  const name = firstName(input.name) || firstName(found.find((c) => c.first_name)?.first_name)

  // Typing your address into the popup is a fresh yes, even after an old unsubscribe.
  try {
    if (input.source === "popup" && (await isUnsubscribed(email))) await setUnsubscribed(email, false)
    await addToWeekly(email, name)
  } catch (e: any) {
    logger.warn(`[signup] weekly list: ${e?.message || e}`)
  }
  if (already) return { status: "already" }
  if (await hasOrdered(knex, email)) return { status: "customer" }

  const target = found[0] || (await customers.createCustomers({ email, has_account: false }))
  const { code, ends } = await createCode(container)
  await customers.updateCustomers(target.id, {
    metadata: { ...(target.metadata || {}), signup_at: new Date().toISOString(), signup_source: input.source, signup_code: code, signup_code_ends: ends.toISOString() },
  })
  await sendWelcome(container, email, name, code)
  logger.info(`[signup] welcome sent (${input.source}) with ${code}`)
  return { status: "sent" }
}

export async function sendFindBag(container: MedusaContainer, to: string, code: string | null, ends: Date | null, test = false) {
  const url = unsubscribeUrl(to)
  const bags = byHandle(await shopProducts(container), FIND_HANDLES)
  if (!bags.length) return false
  const live = !!code && !!ends && ends.getTime() > Date.now() + 6 * 3600_000
  const endsLabel = live ? ends!.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Colombo" }).replace(",", "") : null
  const mail = findBagEmail({ bags, code: live ? code : null, percent: SIGNUP_PERCENT, endsLabel, unsubscribe: url })
  await sendEmail({ to, subject: (test ? "[Test] " : "") + mail.subject, html: mail.html, tag: "find_your_bag", headers: unsubscribeHeaders(url) })
  return true
}

/** Signed up 3 to 5 days ago, no order yet, not sent before. */
export async function runFindBag(container: MedusaContainer, limit = 30) {
  const knex: any = container.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  const customers: any = container.resolve(Modules.CUSTOMER)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const { rows } = await knex.raw(
    `select c.id, c.email, c.metadata from customer c
      where c.deleted_at is null
        and (c.metadata->>'signup_at')::timestamptz between now() - interval '5 days' and now() - interval '3 days'
        and coalesce(c.metadata->>'find_bag_at', '') = ''
        and not exists (select 1 from "order" o where lower(o.email) = lower(c.email) and o.canceled_at is null and o.deleted_at is null)
      limit ?`,
    [limit]
  )
  let sent = 0
  for (const c of rows) {
    try {
      const skip = !realEmail(c.email) || (await isUnsubscribed(c.email))
      // Marked first: a crash may lose one email but never sends it twice.
      await customers.updateCustomers(c.id, { metadata: { ...(c.metadata || {}), find_bag_at: skip ? "skipped" : new Date().toISOString() } })
      if (skip) continue
      const m = c.metadata || {}
      if (await sendFindBag(container, c.email, m.signup_code || null, m.signup_code_ends ? new Date(m.signup_code_ends) : null)) sent++
    } catch (e: any) {
      logger.error(`[find-bag] ${c.id}: ${e?.message || e}`)
    }
  }
  return sent
}
