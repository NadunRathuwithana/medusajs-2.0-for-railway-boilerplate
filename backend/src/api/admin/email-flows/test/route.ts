import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { remindCart, findDueCarts } from "../../../../lib/email-flows/cart-reminder"
import { buildWeekly } from "../../../../lib/email-flows/weekly"
import { sendEmail } from "../../../../lib/email-flows/send"

/**
 * POST /admin/email-flows/test  { flow: "cart" | "weekly" | "due", to?: string, cart_id?: string }
 * Sends a test copy (default to hello@cardle.lk). A cart test creates a real
 * single-use code but never marks the cart, so the customer's own reminder still goes out.
 * "due" only lists the carts the job would email next, without sending anything.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = (req.body ?? {}) as any
  const to = typeof body.to === "string" && body.to.includes("@") ? body.to : "hello@cardle.lk"

  if (body.flow === "due") {
    const due = await findDueCarts(req.scope, 50)
    return res.json({ due: due.map((c) => ({ id: c.id, created_at: c.created_at })) })
  }
  if (body.flow === "cart") {
    if (!body.cart_id) return res.status(400).json({ message: "cart_id is required" })
    const r = await remindCart(req.scope, String(body.cart_id), { to, test: true })
    return res.json(r)
  }
  if (body.flow === "weekly") {
    const email = await buildWeekly(req.scope)
    await sendEmail({
      to,
      from: "Cardle <news@cardle.lk>",
      subject: `[Test] ${email.subject}`,
      html: email.html.replace("{{{RESEND_UNSUBSCRIBE_URL}}}", "https://cardle.lk"),
      tag: "weekly_test",
    })
    return res.json({ status: "sent", to, subject: email.subject })
  }
  res.status(400).json({ message: 'flow must be "cart", "weekly" or "due"' })
}
