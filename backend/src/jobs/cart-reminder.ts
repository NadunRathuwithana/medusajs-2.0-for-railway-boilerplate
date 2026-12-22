import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { runCartReminders } from "../lib/email-flows/cart-reminder"

/** Every 30 minutes: email carts left 24h ago (see lib/email-flows/cart-reminder.ts). Off unless CART_REMINDER_ENABLED=true. */
export default async function cartReminderJob(container: MedusaContainer) {
  if (process.env.CART_REMINDER_ENABLED !== "true") return
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    const n = await runCartReminders(container)
    if (n) logger.info(`[cart-reminder] processed ${n} cart(s)`)
  } catch (e: any) {
    logger.error(`[cart-reminder] run failed: ${e?.message || e}`)
  }
}

export const config = {
  name: "cart-reminder",
  schedule: "*/30 * * * *",
}
