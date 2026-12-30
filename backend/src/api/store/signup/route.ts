import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { signup, signupEnabled } from "../../../lib/email-flows/signup"

/**
 * POST /store/signup { email }
 * The answer is the same whether or not the address is already known, so it
 * can't be used to look up customers.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!signupEnabled()) return res.status(404).json({ message: "Not found" })
  const email = (req.body as any)?.email
  if (typeof email !== "string" || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: "Please enter a valid email address." })
  }
  try {
    await signup(req.scope, { email, source: "popup" })
  } catch (e: any) {
    req.scope.resolve(ContainerRegistrationKeys.LOGGER).error(`[signup] ${e?.message || e}`)
    return res.status(500).json({ message: "That didn't work. Please try again." })
  }
  return res.json({ ok: true })
}
