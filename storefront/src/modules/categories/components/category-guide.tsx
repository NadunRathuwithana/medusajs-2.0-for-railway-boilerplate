import { ReactNode } from "react"
import { getCatalog } from "@modules/blog/components/bag-table"
import { getCheapestVariant, getPricesForVariant } from "@lib/util/get-product-price"
import { jsonLdScript } from "@lib/util/seo"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

// Buying-guide text and FAQ under the product grid of the main category
// pages. Sits below the products so shoppers see bags first; gives Google and
// AI answers real text for "tote bags sri lanka", "duffel bag sri lanka" etc.
// Facts here must match /shipping, /returns and /faq. "From" prices are live.

const DELIVERY = "Island-wide delivery is LKR 500 and usually takes 3–10 working days."
const RETURNS = "You have 7 days after delivery to request an exchange or return, as set out in our returns policy."

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <LocalizedClientLink
    href={href}
    className="font-medium text-[#111111] underline decoration-gray-300 decoration-2 underline-offset-4 hover:decoration-[#111111] transition-colors"
  >
    {children}
  </LocalizedClientLink>
)

type Guide = {
  title: string
  intro: (from: string | null) => ReactNode
  links: { href: string; label: string }[]
  faq: (from: string | null) => { q: string; a: string }[]
}

const GUIDES: Record<string, Guide> = {
  "tote-bags": {
    title: "Tote bags, handmade in Sri Lanka",
    intro: (from) => (
      <>
        <p>
          Every Cardle tote is made to order in Sri Lanka, in heavy cotton canvas or soft textured
          fabrics like corduroy and bouclé. They are built for the way people here actually carry:
          a laptop and notebooks to work or uni, the weekly market run, or a day out in Colombo.
        </p>
        <p>
          {from ? <>Prices start from {from}. </> : null}
          {DELIVERY} Cash on delivery is available at checkout. Not sure which one? Read our{" "}
          <A href="/blog/how-to-choose-a-tote-bag">tote bag size guide</A> or the{" "}
          <A href="/blog/tote-bag-prices-sri-lanka">tote bag price guide</A>.
        </p>
      </>
    ),
    links: [
      { href: "/blog/how-to-choose-a-tote-bag", label: "How to choose a tote bag" },
      { href: "/blog/tote-bag-prices-sri-lanka", label: "Tote bag prices in Sri Lanka" },
      { href: "/blog/how-to-care-for-canvas-tote-bag", label: "Caring for a canvas tote" },
    ],
    faq: (from) => [
      {
        q: "How much does a tote bag cost at Cardle?",
        a: `${from ? `Cardle totes currently start from ${from}. ` : ""}Each bag's price is shown on its page, and the price guide on our blog compares them all.`,
      },
      { q: "Do you deliver tote bags island-wide?", a: `Yes. ${DELIVERY}` },
      { q: "Can I pay cash on delivery?", a: "Yes. Cash on delivery is available at checkout, along with card and instalment options." },
      { q: "Can I exchange a tote if it is not right?", a: RETURNS },
      { q: "Can I machine wash a canvas tote?", a: "No. Wipe it clean with a damp cloth and let it air dry in the shade. Machine washing can shrink the canvas and loosen the stitching." },
    ],
  },
  "duffel-bags": {
    title: "Duffel bags for travel and the gym",
    intro: (from) => (
      <>
        <p>
          Cardle duffels are made from cotton canvas with reinforced stitching and a zip top, sized
          for one to three nights away or a daily gym session. One big compartment, two handles, and
          you are out the door.
        </p>
        <p>
          {from ? <>Prices start from {from}. </> : null}
          {DELIVERY} For what to look for and how to pick a size, read our{" "}
          <A href="/blog/duffel-bag-guide-sri-lanka">duffel bag guide</A>.
        </p>
      </>
    ),
    links: [
      { href: "/blog/duffel-bag-guide-sri-lanka", label: "Duffel bag guide for Sri Lanka" },
      { href: "/blog/how-to-care-for-canvas-tote-bag", label: "Caring for canvas bags" },
    ],
    faq: (from) => [
      { q: "What size duffel bag do I need for a weekend?", a: "For one to three nights, a duffel roughly 16 to 20 inches long is usually enough for clothes, shoes and a toiletry bag. Each bag's size is on its product page." },
      {
        q: "How much is a duffel bag at Cardle?",
        a: `${from ? `Cardle duffels currently start from ${from}. ` : ""}Each bag's price is shown on its page.`,
      },
      { q: "Is a canvas duffel good for the gym?", a: "Yes. Cotton canvas is strong and breathes well. Keep wet gym clothes in a separate bag inside so the canvas stays dry." },
      { q: "Do you deliver duffel bags island-wide?", a: `Yes. ${DELIVERY}` },
    ],
  },
  "crossbody-bags": {
    title: "Crossbody bags for hands-free days",
    intro: (from) => (
      <>
        <p>
          A Cardle crossbody sits close to your body and keeps your hands free: phone, wallet, keys
          and sunglasses, ready for errands, markets, buses and trains. Each one is made to order in
          Sri Lanka.
        </p>
        <p>
          {from ? <>Prices start from {from}. </> : null}
          {DELIVERY} Still deciding? Read <A href="/blog/crossbody-vs-tote-bag">crossbody bag vs tote bag</A>.
        </p>
      </>
    ),
    links: [
      { href: "/blog/crossbody-vs-tote-bag", label: "Crossbody bag or tote bag?" },
      { href: "/categories/tote-bags", label: "Shop tote bags" },
    ],
    faq: (from) => [
      { q: "Is a crossbody bag safer than a tote?", a: "Usually, yes. It sits in front of you and is harder to grab or open without you noticing, which helps in busy places." },
      {
        q: "How much is a crossbody bag at Cardle?",
        a: `${from ? `Cardle crossbody bags currently start from ${from}. ` : ""}Each bag's price is shown on its page.`,
      },
      { q: "Do you deliver crossbody bags island-wide?", a: `Yes. ${DELIVERY}` },
      { q: "Can I exchange it if it is not right?", a: RETURNS },
    ],
  },
}

async function fromPrice(countryCode: string, handle: string) {
  const products = (await getCatalog(countryCode)).filter((p) =>
    (p.categories || []).some((c) => c.handle === handle)
  )
  let min: { n: number; cur: string } | null = null
  for (const p of products) {
    const info = getPricesForVariant(getCheapestVariant(p))
    if (info && (!min || info.calculated_price_number < min.n)) {
      min = { n: info.calculated_price_number, cur: info.currency_code }
    }
  }
  return min ? `${min.cur.toUpperCase()} ${Math.round(min.n).toLocaleString("en-US")}` : null
}

export default async function CategoryGuide({ handle, countryCode }: { handle: string; countryCode: string }) {
  const g = GUIDES[handle]
  if (!g) return null
  const from = await fromPrice(countryCode, handle)
  const faq = g.faq(from)

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }

  return (
    <section className="border-t border-gray-200 mt-16 md:mt-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(faqSchema)} />
      <div className="content-container py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
        <div className="lg:col-span-5 flex flex-col gap-6">
          <p className="text-xs font-bold tracking-[0.2em] text-gray-500 uppercase">Buying guide</p>
          <h2 className="text-3xl md:text-5xl font-bold uppercase tracking-tighter leading-[0.95] text-[#111111]">
            {g.title}
          </h2>
          <div className="flex flex-col gap-4 text-[16px] leading-[1.75] text-gray-600">{g.intro(from)}</div>
          <ul className="flex flex-col gap-2 pt-2">
            {g.links.map((l) => (
              <li key={l.href}>
                <LocalizedClientLink
                  href={l.href}
                  className="group inline-flex items-center gap-2 text-sm font-semibold text-[#111111]"
                >
                  <span className="group-hover:underline underline-offset-4">{l.label}</span>
                  <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
                </LocalizedClientLink>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-7">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-2">Questions</h2>
          <div className="divide-y divide-gray-200 border-y border-gray-200">
            {faq.map((f, i) => (
              <details key={f.q} className="group py-5" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 [&::-webkit-details-marker]:hidden">
                  <h3 className="text-[17px] font-semibold text-[#111111]">{f.q}</h3>
                  <span
                    aria-hidden
                    className="relative mt-1.5 h-3.5 w-3.5 shrink-0 before:absolute before:left-0 before:top-1/2 before:h-[2px] before:w-full before:-translate-y-1/2 before:bg-[#111111] after:absolute after:left-1/2 after:top-0 after:h-full after:w-[2px] after:-translate-x-1/2 after:bg-[#111111] after:transition-transform group-open:after:scale-y-0"
                  />
                </summary>
                <p className="mt-3 pr-10 text-gray-600 leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
