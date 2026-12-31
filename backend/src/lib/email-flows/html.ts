/**
 * HTML for Cardle's customer emails: welcome, find your bag, cart reminder,
 * weekly, after delivery, next bag. Table layout with inline styles so it
 * holds up in Gmail, Apple Mail and Outlook. Everything shown comes from the
 * store's own data; values are escaped before they go into the markup.
 */

const STORE = (process.env.STORE_URL || "https://cardle.lk").replace(/\/$/, "")
const MEDIA = "https://media.cardle.lk/medusa-media/"
const INK = "#23261a"
const MUTED = "#6a6c62"
const LILAC = "#e4dbf5"
const SKY = "#dbe4f0"
const CREAM = "#f8ecd2"
const F = "font-family:Inter,Helvetica,Arial,sans-serif;"
const WHATSAPP = "+94 77 949 7859"

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!))

export const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-US")}`

/** Product photos are 2K originals; serve an email-sized copy through the storefront's image optimizer. */
export const emailImg = (url: string | null | undefined, w = 640) =>
  url ? `${STORE}/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=75` : `${STORE}/cardle-premium-cotton-tote-bags-logo.png`

/** Fixed photos used by the emails that don't depend on what was bought. */
const PHOTO = {
  welcome: MEDIA + "2-01M6XAKGZENK06HK461DFC1VT2.jpg",
  sierra: MEDIA + "Change_pink_to_green_93ff9518_2K-01M73D6ABZEFXK3J6YGG1TVGEJ.jpg",
  shift: MEDIA + "Change_brown_to_green_e4895f9f_2K-01M73M2N4Z4J0G09PBKJPVJKDZ.jpg",
  care: MEDIA + "1 (1)-01M1QZCF4E4H4TRH96KZADSWQW.jpeg",
  bunny: MEDIA + "bunny-01M9R5R9E2KTJ1FAD8Q8PTXVFG.jpg",
  jellyfish: MEDIA + "octopus-01M9R94J2RVKC9ZKNJ8DKJJ00K.jpg",
  turtle: MEDIA + "tortoise-01M9R97NFZJ8T85GNSTF5WJB7P.jpg",
}

export type EmailProduct = { title: string; handle: string; thumbnail?: string | null; price: number; original?: number | null }
export type Email = { subject: string; preheader: string; html: string }

const utm = (medium: string, content: string) => `utm_source=email&utm_medium=${medium}&utm_content=${encodeURIComponent(content)}`
const shopUrl = (medium: string, content = "shop_all") => `${STORE}/lk/store?${utm(medium, content)}`
const productUrl = (handle: string, medium: string) => `${STORE}/lk/products/${encodeURIComponent(handle)}?${utm(medium, handle)}`

// --- building blocks (each returns a <tr>, table() wraps rows) ---
const table = (rows: string, style = "") =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;${style}">${rows}</table>`
const row = (content: string, style = "") => `<tr><td style="${F}color:${INK};${style}">${content}</td></tr>`
const gap = (n: number) => row("&nbsp;", `font-size:0;line-height:0;height:${n}px;`)
const h1 = (t: string) => row(t, "font-size:36px;line-height:40px;font-weight:700;letter-spacing:-1px;padding:0 28px 14px;")
const h2 = (t: string) => row(t, "font-size:25px;line-height:30px;font-weight:700;letter-spacing:-.5px;padding:36px 28px 16px;")
const p = (t: string) => row(t, "font-size:16px;line-height:25px;padding:0 28px 22px;")
const img = (src: string, alt: string, radius = "0") =>
  `<img src="${esc(src)}" alt="${esc(alt)}" width="100%" style="display:block;width:100%;height:auto;border:0;border-radius:${radius};">`
const button = (href: string, label: string, pad = "4px 28px 32px") =>
  row(
    `<a href="${esc(href)}" style="display:block;background:${INK};border:1px solid ${MUTED};color:#ffffff;text-decoration:none;text-align:center;font-size:16px;font-weight:600;line-height:22px;padding:17px 20px;border-radius:40px;">${esc(label)}</a>`,
    `padding:${pad};`
  )
const link = (href: string, inner: string) => `<a href="${esc(href)}" style="color:${INK};text-decoration:none;">${inner}</a>`
/**
 * The light background is part of the logo image, not a table colour: dark mode
 * in Gmail and Outlook recolours backgrounds but never pictures, and the dark
 * logo would vanish.
 */
const logo = (medium: string) =>
  row(
    link(`${STORE}/lk?${utm(medium, "logo")}`, `<img src="${STORE}/email/logo-light.png" alt="Cardle" width="100%" style="display:block;width:100%;height:auto;border:0;">`),
    "padding:0;font-size:0;"
  )
const plainHead = (medium: string) => logo(medium) + gap(34)
const hero = (medium: string, photo: string, alt: string, href: string) =>
  logo(medium) + row(link(href, img(emailImg(photo, 1200), alt)), "padding:0;font-size:0;")

const price = (x: { price: number; original?: number | null }) =>
  `${rs(x.price)}${x.original && x.original > x.price ? ` <span style="color:${MUTED};text-decoration:line-through;font-weight:400;">${rs(x.original)}</span>` : ""}`
const bigPrice = (x: EmailProduct) => row(price(x), "font-size:20px;line-height:26px;font-weight:700;padding:0 28px 18px;")

const card = (x: EmailProduct, medium: string) =>
  link(
    productUrl(x.handle, medium),
    `${img(emailImg(x.thumbnail), x.title, "14px")}<div style="font-size:16px;line-height:21px;font-weight:600;padding-top:11px;">${esc(x.title)}</div><div style="font-size:14px;line-height:21px;font-weight:600;">${price(x)}</div>`
  )
function grid(list: EmailProduct[], medium: string) {
  let rows = ""
  for (let i = 0; i < list.length; i += 2) {
    const cell = (x?: EmailProduct) =>
      `<td width="50%" valign="top" style="${F}color:${INK};padding:0 7px 24px;">${x ? card(x, medium) : ""}</td>`
    rows += `<tr>${cell(list[i])}${cell(list[i + 1])}</tr>`
  }
  return row(table(rows), "padding:0 21px;")
}
const codeBox = (code: string, note: string, bg: string) =>
  row(
    table(
      row("Your code", "font-size:14px;line-height:20px;text-align:center;padding:20px 16px 2px;") +
        row(esc(code), "font-size:29px;line-height:36px;font-weight:700;letter-spacing:2px;text-align:center;padding:0 10px;") +
        row(esc(note), "font-size:14px;line-height:20px;text-align:center;padding:4px 20px 20px;"),
      `background:${bg};border-radius:18px;`
    ),
    "padding:0 28px 20px;"
  )
const hi = (name?: string | null) => (name ? `Hi ${esc(name)}, ` : "")
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const greet = (name: string | null | undefined, rest: string) => (name ? hi(name) + rest : cap(rest))

function shell(o: { title: string; preheader: string; body: string; why: string; unsubscribe: string }) {
  const a = (href: string, label: string) => `<a href="${href}" style="color:${INK};">${label}</a>`
  const foot = row(
    `<b>Questions? We answer.</b><br>Reply to this email or ${a("https://wa.me/94779497859", "WhatsApp")} ${WHATSAPP}.<br><br>Island-wide delivery, Rs 500, 3 to 10 working days.<br>Card, cash on delivery, Koko and Mintpay.<br><br>${a("https://www.instagram.com/cardle_lk", "Instagram")} &nbsp; ${a("https://www.facebook.com/cardle.lk", "Facebook")} &nbsp; ${a("https://www.tiktok.com/@cardle.srilanka", "TikTok")}<br><br><span style="color:${MUTED};font-size:13px;line-height:20px;">Cardle, Sri Lanka<br>${esc(o.why)} <a href="${o.unsubscribe}" style="color:${MUTED};">Unsubscribe</a></span>`,
    "font-size:14px;line-height:22px;background:#f3f1ec;padding:32px 28px 36px;"
  )
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(o.title)}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"><style>:root{color-scheme:light}body{margin:0;padding:0;background:#ffffff}</style></head>
<body style="margin:0;padding:0;background:#ffffff;"><div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center"><!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->${table(o.body + foot, "max-width:600px;margin:0 auto;background:#ffffff;")}<!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`
}

// --- 1. Welcome ---
export function welcomeEmail(o: { firstName?: string | null; code: string; percent: number; days: number; favourites: EmailProduct[]; unsubscribe: string }): Email {
  const m = "welcome"
  const subject = `Your ${o.percent}% off is inside`
  const preheader = "Welcome to Cardle. Here is your code."
  const body =
    hero(m, PHOTO.welcome, "Woman carrying a Cardle tote", shopUrl(m, "hero")) +
    gap(34) +
    h1(greet(o.firstName, "welcome to Cardle")) +
    p("We make big, tough cotton canvas bags, stitched here in Sri Lanka. One bag that carries everything, so you can stop carrying three.") +
    p(`Here is <b>${o.percent}% off</b> your first one.`) +
    codeBox(o.code, `${o.percent}% off your bags. Enter it at checkout. Works once, for ${o.days} days.`, LILAC) +
    button(shopUrl(m, "button"), "Pick my bag") +
    (o.favourites.length ? h2("Start with a favourite") + grid(o.favourites, m) : "") +
    gap(14)
  return { subject, preheader, html: shell({ title: subject, preheader, body, why: "You got this because you signed up at cardle.lk.", unsubscribe: o.unsubscribe }) }
}

// --- 2. Find your bag ---
const MATCHES: Record<string, { head: string; text: string; photo?: string }> = {
  "sierra-tote": { head: "Laptop and documents: Sierra", text: "Smart two-tone canvas for the office and lectures.", photo: PHOTO.sierra },
  "cardle-shift": { head: "Hands free: Shift", text: "A crossbody with a flap, front pockets and an adjustable strap.", photo: PHOTO.shift },
  "horizon-tote": { head: "Always losing your keys: Horizon", text: "Two big front pockets, a zip top and pockets inside." },
  "ridge-tote": { head: "Carrying everything: Ridge", text: "Soft ribbed fabric, deep outer pockets, room for a laptop and a bottle." },
}
export const FIND_HANDLES = Object.keys(MATCHES)

export function findBagEmail(o: { bags: EmailProduct[]; code?: string | null; percent: number; endsLabel?: string | null; unsubscribe: string }): Email {
  const m = "find_your_bag"
  const subject = "Which Cardle is yours?"
  const bags = o.bags.filter((b) => MATCHES[b.handle])
  const words = ["", "One bag", "Two bags", "Three bags", "Four bags"][bags.length] || "Our bags"
  const preheader = `${words}, made for different kinds of day.`
  const body =
    plainHead(m) +
    h1(subject) +
    p(`${words}, made for different kinds of day. Find the one that sounds like you.`) +
    bags
      .map((b) => {
        const x = MATCHES[b.handle]
        const u = productUrl(b.handle, m)
        return (
          row(link(u, img(emailImg(x.photo || b.thumbnail, 1200), b.title, "18px")), "padding:0 28px;font-size:0;") +
          row(link(u, esc(x.head)), "font-size:22px;line-height:27px;font-weight:700;letter-spacing:-.3px;padding:16px 28px 4px;") +
          row(`${esc(x.text)}<br>${price(b)}`, "font-size:16px;line-height:24px;padding:0 28px 34px;")
        )
      })
      .join("") +
    button(shopUrl(m), "See all bags", "0 28px 34px") +
    (o.code ? codeBox(o.code, `Your ${o.percent}% off still works.${o.endsLabel ? ` Ends ${o.endsLabel}.` : ""}`, SKY) : "") +
    gap(20)
  return { subject, preheader, html: shell({ title: subject, preheader, body, why: "You got this because you signed up at cardle.lk.", unsubscribe: o.unsubscribe }) }
}

// --- 3. Cart reminder ---
export type ReminderItem = { title: string; variant?: string | null; quantity: number; total: number; full: number; thumbnail?: string | null }

export function cartReminderEmail(o: {
  firstName?: string | null
  items: ReminderItem[]
  /** What the bags cost in the cart now. */
  subtotal: number
  /** LKR off with the code; 0 sends the reminder without a code. */
  saving: number
  code?: string | null
  /** Already formatted in Colombo time, e.g. "Thu 24 Dec, 11:50 AM". */
  endsLabel?: string | null
  recoverUrl: string
  unsubscribe: string
}): Email {
  const withCode = !!o.code && o.saving > 0
  const first = o.items[0]
  const more = o.items.length - 1
  const what = more > 0 ? "Your bags are" : `Your ${first.title} is`
  const it = more > 0 ? "them" : "it"
  const subject = `${what} still here`
  const preheader = withCode ? "Take 10% off if you come back in 48 hours." : "Your cart is saved and ready."
  const full = o.items.reduce((s, i) => s + i.full, 0)
  const pay = o.subtotal - (withCode ? o.saving : 0)
  const line = (a: string, b: string, st = "") =>
    `<tr><td valign="top" style="${F}color:${INK};font-size:16px;line-height:25px;padding-bottom:8px;${st}">${a}</td><td valign="top" align="right" style="${F}color:${INK};font-size:16px;line-height:25px;padding-bottom:8px;white-space:nowrap;${st}">${b}</td></tr>`
  const lines = o.items
    .map((i) =>
      line(
        `<b>${esc(i.title)}</b><br><span style="color:${MUTED};">${i.variant ? esc(i.variant) + ", " : ""}qty ${i.quantity}</span>`,
        withCode ? `<span style="color:${MUTED};text-decoration:line-through;">${rs(i.full)}</span>` : rs(i.total)
      )
    )
    .join("")
  const totals =
    (withCode ? line("Your 10% off", `&minus; ${rs(full - pay)}`) : "") +
    line(withCode ? "You pay" : "Total", rs(pay), "font-size:21px;font-weight:700;padding-top:4px;") +
    `<tr><td colspan="2" style="${F}color:${MUTED};font-size:14px;line-height:20px;">Plus Rs 500 delivery</td></tr>`
  const body =
    hero("cart_reminder", first.thumbnail || PHOTO.welcome, first.title, o.recoverUrl) +
    gap(34) +
    h1(esc(`${what} still in your cart`)) +
    p(
      withCode
        ? `${greet(o.firstName, `you left ${it} behind.`)} Come back in the next 48 hours and take <b>10% off</b> the full price.`
        : `${greet(o.firstName, `you left ${it} behind.`)} Your cart is saved, so you can pick up where you stopped.`
    ) +
    row(table(lines + totals), "padding:0 28px 22px;") +
    button(o.recoverUrl, "Finish my order", withCode ? "0 28px 14px" : "0 28px 34px") +
    (withCode
      ? row(
          `Code <b>${esc(o.code)}</b> is added for you when you tap.${o.endsLabel ? `<br>It ends ${esc(o.endsLabel)}.` : ""}`,
          "font-size:14px;line-height:21px;text-align:center;padding:0 28px 34px;"
        )
      : "") +
    row(
      "<b>Not sure yet?</b><br>Pay cash on delivery, or split it into 3 with Koko or Mintpay. Want to ask about size or colour first? Just reply.",
      `font-size:16px;line-height:25px;background:${SKY};padding:28px;`
    )
  return { subject, preheader, html: shell({ title: subject, preheader, body, why: "You got this because you left a bag in your cart at cardle.lk.", unsubscribe: o.unsubscribe }) }
}

// --- 4. Weekly ---
export function weeklyEmail(o: { trending: (EmailProduct & { subtitle?: string | null })[]; latest: EmailProduct[] }): Email {
  const m = "weekly"
  const [top, ...rest] = o.trending
  const subject = "The bag everyone picked this week"
  const preheader = `${top.title} is number one. Plus the newest bags in.`
  const body =
    hero(m, top.thumbnail || PHOTO.welcome, top.title, productUrl(top.handle, m)) +
    gap(34) +
    h1(subject) +
    p(`${esc(top.title)} is number one this week.${top.subtitle ? ` ${esc(top.subtitle.replace(/\.?$/, "."))}` : ""}`) +
    bigPrice(top) +
    button(productUrl(top.handle, m), `Shop ${top.title}`) +
    (rest.length ? h2("Also popular") + grid(rest, m) : "") +
    row(
      table((o.latest.length ? h2("Newest in") + grid(o.latest, m) : gap(30)) + button(shopUrl(m), "See all bags", "0 28px 34px"), `background:${LILAC};`),
      "padding:12px 0 0;"
    )
  return {
    subject,
    preheader,
    html: shell({ title: subject, preheader, body, why: "You're getting this because you signed up or ordered from Cardle.", unsubscribe: "{{{RESEND_UNSUBSCRIBE_URL}}}" }),
  }
}

// --- 5. After delivery: same words and symbols as the printed care card ---
const CARE: [string, string, string][] = [
  ["handwash", "Hand wash only", "Cool or lukewarm water"],
  ["nomachine", "No machine", "Wash or dry"],
  ["nowring", "Do not wring", "Press gently to drain"],
  ["nobleach", "Do not bleach", "No hazardous chemicals"],
  ["iron", "Iron, high heat", "Do not iron on print"],
  ["dryclean", "Dry clean", "Gentle process, no harsh solvents"],
]

export function careEmail(o: { firstName?: string | null; unsubscribe: string }): Email {
  const m = "after_delivery"
  const subject = "How is your new bag?"
  const preheader = "How to care for your Cardle, so it stays by your side for years."
  const cell = ([k, a, b]: [string, string, string]) =>
    `<td width="50%" valign="top" align="center" style="${F}color:${INK};padding:0 8px 28px;"><img src="${STORE}/email/care-${k}-v2.png" alt="" width="84" height="84" style="display:block;margin:0 auto 10px;border:0;"><div style="font-size:16px;line-height:21px;font-weight:700;">${a}</div><div style="font-size:14px;line-height:20px;">${b}</div></td>`
  let rows = ""
  for (let i = 0; i < CARE.length; i += 2) rows += `<tr>${cell(CARE[i])}${cell(CARE[i + 1])}</tr>`
  const body =
    hero(m, PHOTO.care, "Woman with an Anchor Tote on her shoulder", shopUrl(m, "hero")) +
    gap(34) +
    h1(subject) +
    p(`${greet(o.firstName, "your Cardle bag is crafted from 100% cotton canvas.")} With a little gentle care, it only grows softer and more beautiful with time.`) +
    row(table(h2("How to care for it") + row(table(rows), "padding:8px 14px 6px;"), `background:${SKY};`), "padding:6px 0 0;") +
    row("Treat it kindly, and it will stay by your side for years to come.", "font-size:20px;line-height:28px;font-weight:700;letter-spacing:-.2px;padding:34px 28px 28px;") +
    row(
      table(
        row("Show us where it goes", "font-size:23px;line-height:28px;font-weight:700;padding:28px 26px 8px;") +
          row(`Post your bag and tag ${link("https://www.instagram.com/cardle_lk", "<b>@cardle_lk</b>")}. We love seeing real days out with real bags.`, "font-size:16px;line-height:24px;padding:0 26px 28px;"),
        `background:${LILAC};border-radius:20px;`
      ),
      "padding:0 28px 26px;"
    ) +
    row(`<b>Something not right?</b> WhatsApp us on ${WHATSAPP} and we will sort it out.`, "font-size:16px;line-height:24px;padding:0 28px 36px;")
  return { subject, preheader, html: shell({ title: subject, preheader, body, why: "You got this because you ordered from Cardle.", unsubscribe: o.unsubscribe }) }
}

// --- 6. A month later ---
export function nextBagEmail(o: { firstName?: string | null; pick: EmailProduct & { subtitle?: string | null }; others: EmailProduct[]; keytagPrice: number; unsubscribe: string }): Email {
  const m = "next_bag"
  const shift = o.pick.handle === "cardle-shift"
  const subject = shift ? "A small one for the light days" : `Meet ${o.pick.title}`
  const preheader = `${o.pick.title}, plus three crochet keytags.`
  const tag = (src: string, name: string) =>
    `<td width="33%" valign="top" align="center" style="${F}color:${INK};padding:0 5px 26px;font-size:15px;line-height:21px;font-weight:600;">${img(emailImg(src, 384), `${name} keytag`, "14px")}<div style="padding-top:9px;">${name}</div></td>`
  const text = shift
    ? greet(o.firstName, "your Cardle does the heavy days. For the light ones there is Shift: a small canvas crossbody that leaves both hands free.")
    : `${greet(o.firstName, `we think ${esc(o.pick.title)} would get along with the Cardle you have.`)}${o.pick.subtitle ? ` ${esc(o.pick.subtitle.replace(/\.?$/, "."))}` : ""}`
  const body =
    hero(m, shift ? PHOTO.shift : o.pick.thumbnail || PHOTO.welcome, o.pick.title, productUrl(o.pick.handle, m)) +
    gap(34) +
    h1(shift ? "For the light days, meet Shift" : `Meet ${esc(o.pick.title)}`) +
    p(text) +
    bigPrice(o.pick) +
    button(productUrl(o.pick.handle, m), shift ? "See Shift" : `See ${o.pick.title}`) +
    row(
      table(
        h2("Add a little friend") +
          p(`Crochet keytags, made by hand. Add one to any bag for ${rs(o.keytagPrice)}.`) +
          row(table(`<tr>${tag(PHOTO.bunny, "Bunny")}${tag(PHOTO.jellyfish, "Jellyfish")}${tag(PHOTO.turtle, "Sea Turtle")}</tr>`), "padding:0 23px;"),
        `background:${CREAM};`
      ),
      "padding:0;"
    ) +
    (o.others.length ? h2("Or go bigger") + grid(o.others, m) : "") +
    gap(10)
  return { subject, preheader, html: shell({ title: subject, preheader, body, why: "You got this because you ordered from Cardle.", unsubscribe: o.unsubscribe }) }
}
