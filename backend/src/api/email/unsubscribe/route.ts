import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { setUnsubscribed } from "../../../lib/email-flows/contacts"
import { esc } from "../../../lib/email-flows/html"
import { validUnsubscribe } from "../../../lib/email-flows/shared"

const page = (title: string, body: string) =>
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head><body style="margin:0;background:#e4dbf5;color:#23261a;font:16px/1.5 Inter,Helvetica,Arial,sans-serif"><main style="max-width:420px;margin:12vh auto;padding:32px 28px;background:#fff;border-radius:20px"><h1 style="font-size:28px;line-height:1.15;margin:0 0 12px">${title}</h1>${body}</main></body></html>`

function read(req: MedusaRequest) {
  const email = String(req.query.e || "").toLowerCase()
  return email && validUnsubscribe(email, String(req.query.t || "")) ? email : null
}
const bad = (res: MedusaResponse) =>
  res.status(400).type("html").send(page("This link is not valid", "<p>Email hello@cardle.lk and we will take you off the list.</p>"))

/** Shows a button instead of acting, because mail scanners open every link. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const email = read(req)
  if (!email) return bad(res)
  res.type("html").send(
    page(
      "Stop Cardle emails?",
      `<p>We will stop sending offers and news to <b>${esc(email)}</b>. You will still get emails about your orders.</p><form method="post"><button style="width:100%;border:0;border-radius:40px;background:#23261a;color:#fff;font:600 16px/1 inherit;padding:18px;cursor:pointer">Unsubscribe</button></form>`
    )
  )
}

/** The page's button, and the one-click unsubscribe in Gmail and Apple Mail. */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const email = read(req)
  if (!email) return bad(res)
  try {
    await setUnsubscribed(email, true)
  } catch (e: any) {
    req.scope.resolve(ContainerRegistrationKeys.LOGGER).error(`[unsubscribe] ${e?.message || e}`)
    return res.status(500).type("html").send(page("That didn't work", "<p>Please try again, or email hello@cardle.lk and we will do it for you.</p>"))
  }
  res.type("html").send(page("You are unsubscribed", "<p>No more offers or news from us. Emails about your orders still come through.</p>"))
}
