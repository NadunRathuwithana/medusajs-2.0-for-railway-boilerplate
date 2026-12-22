/**
 * HTML for Cardle's marketing emails (cart reminder, weekly picks).
 * Table layout with inline styles so it holds up in Gmail, Apple Mail and
 * Outlook. Everything shown comes from the store's own data; values are
 * escaped before they go into the markup.
 */

const STORE = (process.env.STORE_URL || "https://cardle.lk").replace(/\/$/, "")
const FONT = "Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!))

export const lkr = (n: number) => `LKR ${Math.round(n).toLocaleString("en-US")}`

/** Product photos are 2K originals; serve an email-sized copy through the storefront's image optimizer. */
export const emailImg = (url: string | null | undefined, w = 640) =>
  url ? `${STORE}/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=75` : `${STORE}/cardle-premium-cotton-tote-bags-logo.png`

const utm = (medium: string, content: string) => `utm_source=email&utm_medium=${medium}&utm_content=${encodeURIComponent(content)}`

function shell(opts: { title: string; preheader: string; medium: string; body: string; why: string; unsubscribe: string }) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(opts.title)}</title>
<style>body{margin:0;padding:0;background:#f4f1ec}table{border-collapse:collapse}img{border:0;display:block}a{text-decoration:none}
@media only screen and (max-width:600px){.wrap{width:100%!important}.px{padding-left:20px!important;padding-right:20px!important}.h1{font-size:26px!important;line-height:32px!important}.half{width:50%!important}}</style></head>
<body style="margin:0;padding:0;background:#f4f1ec;font-family:${FONT}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(opts.preheader)}</div>
<table role="presentation" width="100%" style="background:#f4f1ec"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="wrap" width="600" style="width:600px;background:#ffffff">
<tr><td class="px" style="padding:22px 32px" align="left"><a href="${STORE}/lk?${utm(opts.medium, "logo")}"><img src="${STORE}/cardle-premium-cotton-tote-bags-logo.png" width="104" alt="Cardle"></a></td></tr>
<tr><td style="background:#111111;padding:9px 0;text-align:center;color:#ffffff;font-size:10px;letter-spacing:1.5px;font-weight:600;font-family:${FONT}">HANDCRAFTED COTTON CANVAS &nbsp;|&nbsp; MADE IN SRI LANKA</td></tr>
${opts.body}
<tr><td class="px" style="padding:26px 32px;background:#faf8f5;border-top:1px solid #eee7dd;font-family:${FONT}">
<table role="presentation" width="100%"><tr><td style="font-size:12px;line-height:18px;color:#555555">Island-wide delivery, LKR 500, 3 to 10 working days<br>Cash on delivery, cards, Koko and Mintpay</td></tr>
<tr><td style="padding-top:16px"><a href="https://www.instagram.com/cardle_lk"><img src="${STORE}/social/instagram.png" width="22" alt="Instagram" style="display:inline-block;margin-right:10px"></a><a href="https://www.facebook.com/cardle.lk"><img src="${STORE}/social/facebook.png" width="22" alt="Facebook" style="display:inline-block;margin-right:10px"></a><a href="https://www.tiktok.com/@cardle.lk"><img src="${STORE}/social/tiktok.png" width="22" alt="TikTok" style="display:inline-block;margin-right:10px"></a><a href="https://wa.me/94779497859"><img src="${STORE}/social/whatsapp.png" width="22" alt="WhatsApp" style="display:inline-block"></a></td></tr>
<tr><td style="padding-top:14px;font-size:11px;line-height:17px;color:#888888">Cardle, Kurunegala, Sri Lanka &middot; hello@cardle.lk &middot; +94 77 949 7859<br>${esc(opts.why)} <a href="${opts.unsubscribe}" style="color:#555555;text-decoration:underline">Unsubscribe</a></td></tr>
</table></td></tr></table></td></tr></table></body></html>`
}

const button = (href: string, label: string) =>
  `<a href="${href}" style="display:block;background:#111111;color:#ffffff;font-family:${FONT};font-size:16px;font-weight:600;padding:16px 24px;border-radius:12px;text-align:center">${esc(label)}</a>`

// ---------------------------------------------------------------------------
// Cart reminder
// ---------------------------------------------------------------------------

export type ReminderItem = { title: string; variant?: string | null; quantity: number; total: number; thumbnail?: string | null }

export function cartReminderEmail(opts: {
  firstName?: string | null
  items: ReminderItem[]
  subtotal: number
  /** LKR off with the code; 0 sends the reminder without a code. */
  saving: number
  code?: string | null
  /** Already formatted in Colombo time, e.g. "Thu 24 Dec, 11:50 AM". */
  endsLabel?: string | null
  recoverUrl: string
}) {
  const hi = opts.firstName ? `Hi ${esc(opts.firstName)}, you` : "You"
  const withCode = !!opts.code && opts.saving > 0
  const rows = opts.items
    .map(
      (i) => `<tr><td style="padding:14px 0;border-bottom:1px solid #f0ebe4"><table role="presentation" width="100%"><tr>
<td width="92" valign="top"><img src="${emailImg(i.thumbnail, 256)}" width="80" height="100" alt="${esc(i.title)}" style="width:80px;height:100px;object-fit:cover;border-radius:8px;background:#f4f1ec"></td>
<td valign="top" style="font-family:${FONT}"><div style="font-size:15px;font-weight:600;color:#111111">${esc(i.title)}</div><div style="font-size:13px;color:#777777;padding-top:3px">${i.variant ? esc(i.variant) + " &middot; " : ""}Qty ${i.quantity}</div></td>
<td valign="top" align="right" style="font-family:${FONT};font-size:14px;font-weight:600;color:#111111;white-space:nowrap">${lkr(i.total)}</td></tr></table></td></tr>`
    )
    .join("")

  const totals = withCode
    ? `<tr><td style="font-size:14px;color:#777777">Subtotal</td><td align="right" style="font-size:14px;color:#777777;text-decoration:line-through">${lkr(opts.subtotal)}</td></tr>
<tr><td style="font-size:16px;font-weight:700;color:#111111;padding-top:4px">With your code</td><td align="right" style="font-size:16px;font-weight:700;color:#111111;padding-top:4px">${lkr(opts.subtotal - opts.saving)}</td></tr>`
    : `<tr><td style="font-size:16px;font-weight:700;color:#111111">Subtotal</td><td align="right" style="font-size:16px;font-weight:700;color:#111111">${lkr(opts.subtotal)}</td></tr>`

  const codeBox = withCode
    ? `<tr><td class="px" style="padding:20px 32px 0"><table role="presentation" width="100%" style="border:2px dashed #111111;border-radius:12px">
<tr><td align="center" style="padding:16px 12px;font-family:${FONT}"><div style="font-size:11px;letter-spacing:1.5px;font-weight:600;color:#777777">YOUR CODE, 10% OFF THE FULL PRICE</div>
<div style="font-size:26px;letter-spacing:3px;font-weight:800;color:#111111;padding-top:6px">${esc(opts.code)}</div>
<div style="font-size:12px;color:#777777;padding-top:6px">Already added when you tap the button. One use${opts.endsLabel ? `, ends ${esc(opts.endsLabel)}` : ""}.</div></td></tr></table></td></tr>`
    : ""

  const intro = withCode
    ? `${hi} left these in your cart. They're handmade in small batches, so finish your order and take <b>10% off the full price</b>, our thank-you for coming back.`
    : `${hi} left these in your cart. They're handmade in small batches, so they may not stay in stock for long.`

  const body = `<tr><td class="px" style="padding:36px 32px 8px;font-family:${FONT}">
<div class="h1" style="font-size:30px;line-height:36px;font-weight:700;color:#111111">Still thinking it over?</div>
<div style="font-size:15px;line-height:23px;color:#444444;padding-top:12px">${intro}</div></td></tr>
<tr><td class="px" style="padding:8px 32px 0"><table role="presentation" width="100%">${rows}</table></td></tr>
<tr><td class="px" style="padding:18px 32px 4px;font-family:${FONT}"><table role="presentation" width="100%">${totals}</table></td></tr>
${codeBox}
<tr><td class="px" align="center" style="padding:24px 32px 8px">${button(opts.recoverUrl, "Complete my order")}</td></tr>
<tr><td class="px" align="center" style="padding:4px 32px 30px;font-family:${FONT};font-size:12px;color:#888888">Questions? Reply to this email or WhatsApp us on +94 77 949 7859.</td></tr>`

  return {
    subject: withCode ? "Your Cardle bag is waiting, here's 10% off" : "Your Cardle bag is waiting",
    preheader: withCode ? "Finish your order with 10% off the full price, for the next 48 hours." : "The bags in your cart are still here.",
    html: shell({
      title: "Your Cardle bag is waiting",
      preheader: withCode ? "Finish your order with 10% off the full price, for the next 48 hours." : "The bags in your cart are still here.",
      medium: "cart_reminder",
      body,
      why: "You got this because you left items in your cart at cardle.lk.",
      unsubscribe: "mailto:hello@cardle.lk?subject=Unsubscribe%20cart%20reminders",
    }),
  }
}

// ---------------------------------------------------------------------------
// Weekly: trending + new
// ---------------------------------------------------------------------------

export type WeeklyProduct = { title: string; handle: string; thumbnail?: string | null; price: number; original?: number | null }

/** Shopper offers shown in the weekly email while they run (Colombo end time). */
const OFFERS: { until: string; lines: string[] }[] = [
  {
    until: "2026-12-31T23:59:59+05:30",
    lines: ["Flat 20% off with Mintpay, taken off by Mintpay.", "Up to 25% off with selected bank cards, applied by your bank."],
  },
]

function productCard(p: WeeklyProduct, badge?: string) {
  const off = p.original && p.original > p.price ? Math.round((1 - p.price / p.original) * 100) : 0
  const url = `${STORE}/lk/products/${encodeURIComponent(p.handle)}?${utm("weekly", p.handle)}`
  const tag = badge
    ? `<span style="display:inline-block;background:#111111;color:#ffffff;font-size:10px;font-weight:700;letter-spacing:1px;padding:4px 8px;border-radius:20px">${esc(badge)}</span>`
    : ""
  const price =
    `<span style="font-weight:700;color:#111111">${lkr(p.price)}</span>` +
    (off
      ? ` <span style="color:#999999;text-decoration:line-through;font-size:12px">${lkr(p.original!)}</span> <span style="color:#b0262f;font-size:12px;font-weight:600">${off}% off</span>`
      : "")
  return `<td class="half" width="50%" valign="top" style="padding:8px"><a href="${url}" style="color:#111111">
<img src="${emailImg(p.thumbnail, 640)}" width="252" alt="${esc(p.title)}" style="width:100%;max-width:252px;height:auto;border-radius:10px;background:#f4f1ec">
<div style="padding-top:10px;font-family:${FONT}">${tag}<div style="font-size:15px;font-weight:600;color:#111111;padding-top:${badge ? 6 : 0}px">${esc(p.title)}</div><div style="font-size:14px;padding-top:4px">${price}</div></div></a></td>`
}

function grid(products: WeeklyProduct[], badgeFor: (i: number) => string | undefined) {
  let rows = ""
  for (let i = 0; i < products.length; i += 2) {
    rows += `<tr>${productCard(products[i], badgeFor(i))}${products[i + 1] ? productCard(products[i + 1], badgeFor(i + 1)) : '<td class="half" width="50%"></td>'}</tr>`
  }
  return `<table role="presentation" width="100%">${rows}</table>`
}

export function weeklyEmail(opts: { trending: WeeklyProduct[]; latest: WeeklyProduct[]; dateLabel: string; now?: Date }) {
  const now = opts.now ?? new Date()
  const offer = OFFERS.find((o) => now.getTime() < new Date(o.until).getTime())
  const until = offer ? new Date(offer.until).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Colombo" }) : ""
  const count = opts.trending.length
  const body = `<tr><td class="px" style="padding:34px 32px 6px;font-family:${FONT}">
<div style="font-size:11px;letter-spacing:1.5px;font-weight:600;color:#777777">THIS WEEK AT CARDLE &middot; ${esc(opts.dateLabel.toUpperCase())}</div>
<div class="h1" style="font-size:30px;line-height:36px;font-weight:700;color:#111111;padding-top:8px">What everyone's carrying</div>
<div style="font-size:15px;line-height:23px;color:#444444;padding-top:10px">The ${count === 4 ? "four" : count} bags people picked most this week. Handmade in Kurunegala, in small batches.</div></td></tr>
<tr><td class="px" style="padding:12px 24px 0">${grid(opts.trending, (i) => (i === 0 ? "#1 THIS WEEK" : undefined))}</td></tr>
${
  opts.latest.length
    ? `<tr><td class="px" style="padding:26px 32px 0;font-family:${FONT}"><div style="border-top:1px solid #eee7dd;padding-top:26px;font-size:11px;letter-spacing:1.5px;font-weight:600;color:#777777">JUST IN</div>
<div style="font-size:22px;font-weight:700;color:#111111;padding-top:6px">New at Cardle</div></td></tr>
<tr><td class="px" style="padding:8px 24px 0">${grid(opts.latest, () => "NEW")}</td></tr>`
    : ""
}
${
  offer
    ? `<tr><td class="px" style="padding:24px 32px 0"><table role="presentation" width="100%" style="background:#111111;border-radius:12px"><tr><td style="padding:18px 20px;font-family:${FONT};color:#ffffff">
<div style="font-size:15px;font-weight:700">Until ${esc(until)}</div>
<div style="font-size:13px;line-height:20px;color:#dddddd;padding-top:6px">${offer.lines.map(esc).join("<br>")}</div></td></tr></table></td></tr>`
    : ""
}
<tr><td class="px" align="center" style="padding:24px 32px 32px">${button(`${STORE}/lk/store?${utm("weekly", "shop_all")}`, "Shop all bags")}</td></tr>`

  return {
    subject: opts.trending[0] ? `This week at Cardle: the ${opts.trending[0].title} is leading` : "This week at Cardle",
    preheader: "The bags everyone picked this week, plus what's new.",
    html: shell({
      title: "This week at Cardle",
      preheader: "The bags everyone picked this week, plus what's new.",
      medium: "weekly",
      body,
      why: "You're getting this because you signed up or ordered from Cardle.",
      unsubscribe: "{{{RESEND_UNSUBSCRIBE_URL}}}",
    }),
  }
}
