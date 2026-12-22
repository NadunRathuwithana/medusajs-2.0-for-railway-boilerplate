import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { runWeekly } from "../lib/email-flows/weekly"

/** Mondays 9:00 AM Colombo (03:30 UTC): trending + new bags email. */
export default async function weeklyEmailJob(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  try {
    await runWeekly(container)
  } catch (e: any) {
    logger.error(`[weekly-email] failed: ${e?.message || e}`)
  }
}

export const config = {
  name: "weekly-email",
  schedule: "30 3 * * 1",
}
