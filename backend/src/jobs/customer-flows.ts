import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { runAfterOrder } from "../lib/email-flows/after-order"
import { runFindBag, signupEnabled } from "../lib/email-flows/signup"

/**
 * Hourly, 9:15 AM to 7:15 PM Colombo: find your bag, after delivery, next bag.
 * Each has its own switch and is off unless set to "true".
 */
export default async function customerFlowsJob(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const flows: [string, boolean, () => Promise<number>][] = [
    ["find-bag", signupEnabled(), () => runFindBag(container)],
    ["care", process.env.EMAIL_CARE_ENABLED === "true", () => runAfterOrder(container, "care")],
    ["next-bag", process.env.EMAIL_NEXT_BAG_ENABLED === "true", () => runAfterOrder(container, "next")],
  ]
  for (const [name, on, run] of flows) {
    if (!on) continue
    try {
      const n = await run()
      if (n) logger.info(`[${name}] sent ${n}`)
    } catch (e: any) {
      logger.error(`[${name}] run failed: ${e?.message || e}`)
    }
  }
}

export const config = { name: "customer-flows", schedule: "45 3-13 * * *" }
