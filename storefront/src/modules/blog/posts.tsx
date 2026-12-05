import { ReactNode } from "react"
import BagTable, { byType } from "@modules/blog/components/bag-table"
import { Compare, FaqItem, L, Note, P, Section, Steps, UL } from "@modules/blog/components/prose"

// Blog posts. Facts about Cardle (delivery, returns, care, materials) must
// match the policy pages: /shipping, /returns, /faq. Prices and sizes are
// never typed here; BagTable and ShopStrip read them live from the catalog.

export type BlogPost = {
  slug: string
  title: string
  /** <title> tag, max ~60 chars */
  seoTitle: string
  description: string
  category: "Buying guide" | "Care" | "Style"
  published: string
  updated: string
  readMinutes: number
  keywords: string[]
  /** Product photo used as the cover: product handle + gallery index. */
  cover: { handle: string; image: number }
  /** "In short" box at the top of the post. */
  summary: string[]
  /** "Shop the guide" strip under the post. */
  shop: { noun?: string; title: string; href: string; cta: string }
  faq: FaqItem[]
  Body: (props: { countryCode: string }) => ReactNode
}

const DELIVERY =
  "Cardle delivers island-wide in Sri Lanka for LKR 500, usually within 3–10 working days."

const B = ({ children }: { children: ReactNode }) => (
  <strong className="font-semibold text-[#111111]">{children}</strong>
)

export const POSTS: BlogPost[] = [
  {
    slug: "tote-bag-prices-sri-lanka",
    title: "Tote Bag Prices in Sri Lanka: What Your Money Actually Gets You",
    seoTitle: "Tote Bag Prices in Sri Lanka (2026 Guide) | Cardle",
    description:
      "How much does a good tote bag cost in Sri Lanka? What changes the price, what to check before you buy, and live prices for every Cardle bag.",
    category: "Buying guide",
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 5,
    keywords: ["tote bag price in sri lanka", "tote bags sri lanka", "canvas tote bag price"],
    cover: { handle: "horizon-tote", image: 3 },
    summary: [
      "Price follows fabric weight, stitching and pockets far more than the logo.",
      "Check size in inches, strap drop and how the handles are fixed before you buy.",
      "Every Cardle price below is read live from the store.",
    ],
    shop: { title: "Tote bags", href: "/categories/tote-bags", cta: "Shop all totes", noun: "Tote Bag" },
    faq: [
      {
        q: "How much is a canvas tote bag in Sri Lanka?",
        a: "Thin printed promo totes can be very cheap, while sturdy handmade cotton canvas totes with pockets and reinforced handles cost more. The table in this guide shows Cardle's current prices, read live from the store.",
      },
      {
        q: "Is delivery included in the price?",
        a: DELIVERY + " The delivery charge is shown at checkout.",
      },
      {
        q: "Can I pay cash on delivery?",
        a: "Yes. Cash on delivery is available at checkout, along with card and instalment options.",
      },
    ],
    Body: ({ countryCode }) => (
      <>
        <P>
          Search for tote bags in Sri Lanka and you will see prices all over the place. Some
          look almost free, others cost as much as a pair of shoes. The difference is rarely the
          logo. It is mostly the fabric, the stitching and how the bag is put together.
        </P>
        <Section title="What changes the price of a tote bag">
          <UL
            items={[
              <><B>Fabric weight.</B> Thin cotton feels soft in the shop but sags and wears through at the corners. Heavier cotton canvas holds its shape and survives daily use.</>,
              <><B>Handles and stitching.</B> Handles that are box-stitched or reinforced where they meet the bag are what stop a tote tearing when it is full.</>,
              <><B>Pockets, zips and lining.</B> Every extra pocket or closure is more cutting and sewing time.</>,
              <><B>Made to order vs mass produced.</B> Small-batch, handmade bags cost more per piece than factory runs, but you are not paying for unsold stock.</>,
              <><B>Imported vs local.</B> Branded totes bought through global shopping sites often end up costing far more once international shipping and import charges are added.</>,
            ]}
          />
        </Section>
        <Section title="Current Cardle prices">
          <P>
            Every Cardle bag is handmade in Sri Lanka from cotton canvas or textured fabrics. These
            prices come straight from the store, so they are always current.
          </P>
          <BagTable countryCode={countryCode} caption="All Cardle bags, cheapest first. Prices in LKR, updated automatically." />
        </Section>
        <Section title="What to check before you buy any tote">
          <Steps
            items={[
              "The size in inches or centimetres, not just 'large' or 'medium'.",
              "Strap drop: how far the handle hangs. Around 10 inches or more fits over the shoulder comfortably.",
              "How the handles are attached to the body of the bag.",
              "Whether there is an inner pocket for keys and your phone.",
              "The return or exchange policy, in case the size is not right.",
            ]}
          />
          <Note title="Not sure about size?">
            Read our <L href="/blog/how-to-choose-a-tote-bag">tote bag size guide</L>, or go straight
            to the <L href="/categories/tote-bags">tote bag collection</L>.
          </Note>
        </Section>
        <Section title="Delivery and payment">
          <P>
            {DELIVERY} You can pay by cash on delivery, card or instalments at checkout. If something is not right,
            you have 7 days after delivery to request an exchange (see our <L href="/returns">returns policy</L>).
          </P>
        </Section>
      </>
    ),
  },
  {
    slug: "how-to-choose-a-tote-bag",
    title: "How to Choose a Tote Bag: Size, Fabric and Straps Explained",
    seoTitle: "How to Choose a Tote Bag: Size & Fabric Guide | Cardle",
    description:
      "A simple guide to picking the right tote bag: what size fits a laptop or books, canvas vs corduroy vs bouclé, strap length and pockets.",
    category: "Buying guide",
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 5,
    keywords: ["tote bag size guide", "best tote bag for work", "canvas tote bag sri lanka"],
    cover: { handle: "ridge-tote", image: 0 },
    summary: [
      "Start with what you carry: essentials, a laptop, or the weekly shop.",
      "Canvas is the all-rounder; corduroy and bouclé are softer and dressier.",
      "For shoulder carry, look for a strap drop of about 10 inches or more.",
    ],
    shop: { title: "Tote bags", href: "/categories/tote-bags", cta: "Shop all totes", noun: "Tote Bag" },
    faq: [
      {
        q: "What size tote bag fits a laptop?",
        a: "Measure your laptop or its sleeve and compare it with the bag's inside width and height. A tote around 15 x 15 inches leaves more room than a 13 x 13 inch one. Exact sizes are on each product page.",
      },
      {
        q: "Is canvas better than cotton for a tote bag?",
        a: "Canvas is a tightly woven, heavier cotton fabric. It keeps its shape and handles weight better than thin cotton, which makes it the better choice for an everyday bag.",
      },
      {
        q: "How long should tote bag handles be?",
        a: "If you want to carry it on your shoulder, look for a strap drop of roughly 10 inches or more. Shorter handles are fine for carrying by hand.",
      },
    ],
    Body: ({ countryCode }) => (
      <>
        <P>
          A tote looks simple, but the wrong one ends up in a cupboard. Here is how to pick one you
          will actually carry every day, whether that is to work, uni or the market.
        </P>
        <Section title="Start with what goes inside">
          <UL
            items={[
              <><B>Phone, wallet, keys, water bottle:</B> a compact tote around 13 × 13 inches is plenty.</>,
              <><B>Laptop, notebooks, lunch box:</B> go for 15 inches wide or more, and measure your laptop sleeve first.</>,
              <><B>Groceries or a beach day:</B> pick the widest base you can find so things stand upright.</>,
            ]}
          />
        </Section>
        <Section title="Pick the fabric">
          <UL
            items={[
              <><B>Cotton canvas:</B> the classic. Strong, structured and gets better with use. Best all-rounder.</>,
              <><B>Corduroy:</B> soft ribbed texture with a more casual, cosy look.</>,
              <><B>Bouclé:</B> looped, textured fabric that feels soft and looks dressier.</>,
            ]}
          />
        </Section>
        <Section title="Check the straps">
          <P>
            Shoulder carry needs a longer strap drop, roughly 10 inches or more. If you want to wear it
            across your body, look for an adjustable strap instead.
          </P>
          <Note title="Where to find it">
            Cardle lists the strap length in the &quot;Description &amp; Fit&quot; section of each product page.
          </Note>
        </Section>
        <Section title="Compare the sizes">
          <BagTable countryCode={countryCode} filter={byType("Tote Bag")} caption="Cardle tote bags with live sizes and prices." />
          <P>
            Want something hands-free instead? See <L href="/blog/crossbody-vs-tote-bag">crossbody vs tote</L>.
          </P>
        </Section>
      </>
    ),
  },
  {
    slug: "how-to-care-for-canvas-tote-bag",
    title: "How to Clean and Care for a Canvas Tote Bag",
    seoTitle: "How to Clean a Canvas Tote Bag (Without Ruining It) | Cardle",
    description:
      "Keep your canvas tote looking new: how to spot-clean it, why not to machine wash it, how to dry it and how to store it in Sri Lanka's humidity.",
    category: "Care",
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 3,
    keywords: ["how to clean canvas tote bag", "canvas bag care", "tote bag washing"],
    cover: { handle: "essential-tote", image: 7 },
    summary: [
      "Brush off dry dirt, then spot-clean with a damp cloth.",
      "No machine washing, tumble drying, soaking or bleach.",
      "Dry fully in the shade before storing; humidity is the enemy.",
    ],
    shop: { title: "Everyday totes", href: "/categories/tote-bags", cta: "Shop all totes", noun: "Tote Bag" },
    faq: [
      {
        q: "Can I put a canvas tote bag in the washing machine?",
        a: "For Cardle bags, no. Machine washing and tumble drying can shrink the canvas, twist the shape and loosen stitching. Wipe it clean with a damp cloth instead.",
      },
      {
        q: "How do I dry a canvas tote?",
        a: "Let it air dry naturally, stuffed with a towel so it keeps its shape. Keep it out of strong direct sunlight, which can fade the colour.",
      },
    ],
    Body: () => (
      <>
        <P>
          Canvas is tough, but a little care keeps it looking sharp for years. This is the same
          advice we give for every Cardle bag.
        </P>
        <Section title="Everyday cleaning">
          <Steps
            items={[
              "Shake out crumbs and sand, then brush off dry dirt with a soft brush.",
              "Wipe marks with a damp cloth. Work from the outside of the stain inwards.",
              "For a stubborn spot, a drop of mild soap on the cloth, then wipe again with clean water.",
            ]}
          />
        </Section>
        <Section title="Do and don't">
          <Compare
            left={{
              title: "Do",
              points: [
                "Spot-clean with a damp cloth",
                "Use a drop of mild soap for stubborn marks",
                "Air dry in the shade, stuffed with a towel",
                "Store somewhere dry and airy",
              ],
            }}
            right={{
              title: "Don't",
              points: [
                "Machine wash or tumble dry",
                "Soak the whole bag",
                "Use bleach or strong stain removers",
                "Leave it in strong sun for long periods",
              ],
            }}
          />
        </Section>
        <Section title="Drying and storing in a humid climate">
          <P>
            Sri Lanka is humid, so never store a damp bag. Let it air dry fully in a shaded, airy spot,
            stuffed with a towel or paper so it keeps its shape. Store it somewhere dry, not in a sealed
            plastic bag.
          </P>
          <Note title="More questions?">
            Our <L href="/faq">FAQ</L> covers care, delivery and returns.
          </Note>
        </Section>
      </>
    ),
  },
  {
    slug: "duffel-bag-guide-sri-lanka",
    title: "Duffel Bags in Sri Lanka: A Guide for Weekend Trips and the Gym",
    seoTitle: "Duffel Bag Guide Sri Lanka: Travel & Gym Bags | Cardle",
    description:
      "Duffel bag or backpack for a weekend trip? What size to get, what to look for in a gym or travel duffel, and Cardle's canvas duffels with live sizes.",
    category: "Buying guide",
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 4,
    keywords: ["duffel bag sri lanka", "travel bag sri lanka", "gym bag", "weekender bag"],
    cover: { handle: "cardle-voyage", image: 3 },
    summary: [
      "A duffel is the fastest bag to pack for one to three nights or the gym.",
      "Look for a wide zip, handles stitched round the body and an outer pocket.",
      "Cardle's canvas duffels are listed below with live sizes and prices.",
    ],
    shop: { title: "Duffel bags", href: "/categories/duffel-bags", cta: "Shop all duffels", noun: "Duffel Bag" },
    faq: [
      {
        q: "What size duffel bag do I need for a weekend?",
        a: "For one to three nights, a duffel roughly 16 to 20 inches long is usually enough for clothes, shoes and a toiletry bag. Check the size of each bag before you buy.",
      },
      {
        q: "Is a canvas duffel bag good for the gym?",
        a: "Yes. Cotton canvas is strong and breathes better than plastic-coated fabrics. Keep wet gym clothes in a separate bag inside so the canvas stays dry.",
      },
    ],
    Body: ({ countryCode }) => (
      <>
        <P>
          A duffel is the easiest bag for a weekend in Kandy, a trip down south or a daily gym
          session. One big compartment, two handles, and you are out the door.
        </P>
        <Section title="Duffel vs backpack vs suitcase">
          <UL
            items={[
              <><B>Duffel:</B> fastest to pack, fits easily on buses, trains and in a car boot. Best for one to three nights and the gym.</>,
              <><B>Backpack:</B> better if you will walk a lot with it on your back all day.</>,
              <><B>Suitcase:</B> for longer trips and flights where wheels matter.</>,
            ]}
          />
        </Section>
        <Section title="What to look for">
          <Steps
            items={[
              "A wide zip opening so you can see everything inside.",
              "Handles stitched all the way around the body, not just at the top.",
              "An outer pocket for your phone, tickets and keys.",
              "Strong fabric that keeps its shape when half full.",
            ]}
          />
        </Section>
        <Section title="Cardle duffel bags">
          <P>
            Our duffels are handmade from cotton canvas with reinforced stitching. Sizes and prices
            below are live from the store.
          </P>
          <BagTable countryCode={countryCode} filter={byType("Duffel Bag")} caption="Cardle duffel bags, live sizes and prices." />
          <Note title="Delivery">{DELIVERY}</Note>
        </Section>
      </>
    ),
  },
  {
    slug: "crossbody-vs-tote-bag",
    title: "Crossbody Bag or Tote Bag? Which One Should You Carry",
    seoTitle: "Crossbody Bag vs Tote Bag: Which to Choose? | Cardle",
    description:
      "Crossbody or tote? A quick comparison of comfort, security and capacity for city days, travel and work, plus Cardle's crossbody and tote bags.",
    category: "Style",
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 3,
    keywords: ["crossbody bags sri lanka", "crossbody bag vs tote", "sling bag"],
    cover: { handle: "cardle-shift", image: 0 },
    summary: [
      "Crossbody for hands-free days with just the essentials.",
      "Tote when you carry a laptop, books or shopping.",
      "In busy places, a crossbody is harder to grab or open unnoticed.",
    ],
    shop: { title: "Crossbody bags", href: "/categories/crossbody-bags", cta: "Shop crossbody bags", noun: "Crossbody Bag" },
    faq: [
      {
        q: "Is a crossbody bag safer than a tote?",
        a: "Usually, yes. A crossbody sits close to your body and is harder to grab or open without you noticing, which helps in busy places like markets, buses and trains.",
      },
      {
        q: "Can a crossbody bag hold a tablet?",
        a: "Small crossbodies are made for a phone, wallet and keys. Check the width and height on the product page against your tablet before buying.",
      },
    ],
    Body: ({ countryCode }) => (
      <>
        <P>
          Both are everyday bags, but they solve different days. Here is the quick way to decide.
        </P>
        <Section title="The short answer">
          <Compare
            left={{
              title: "Crossbody",
              points: [
                "Hands free, weight across your body",
                "Sits in front of you in crowds",
                "Phone, wallet, keys, sunglasses",
                "Casual and travel-ready",
              ],
            }}
            right={{
              title: "Tote",
              points: [
                "Carries a laptop, books, a water bottle",
                "Easy to drop things in and out",
                "Open top, so keep valuables in a pocket",
                "Relaxed or work-ready",
              ],
            }}
          />
        </Section>
        <Section title="Side by side">
          <UL
            items={[
              <><B>Comfort:</B> a crossbody spreads weight across your body. A heavy tote on one shoulder gets tiring.</>,
              <><B>Security:</B> a crossbody stays in front of you. A tote is open at the top.</>,
              <><B>Capacity:</B> a tote wins easily.</>,
            ]}
          />
        </Section>
        <Section title="Cardle crossbody bags">
          <BagTable countryCode={countryCode} filter={byType("Crossbody Bag")} caption="Cardle crossbody bags, live sizes and prices." />
          <P>
            Browse all <L href="/categories/crossbody-bags">crossbody bags</L> or all <L href="/categories/tote-bags">tote bags</L>.
          </P>
        </Section>
      </>
    ),
  },
  {
    slug: "canvas-tote-vs-plastic-bags",
    title: "Why a Canvas Tote Beats Plastic Bags for Everyday Shopping",
    seoTitle: "Canvas Tote Bags vs Plastic Bags: Why Switch? | Cardle",
    description:
      "Reusable cotton canvas tote bags vs plastic shopping bags: durability, cost over time and how to make the switch for groceries and daily errands.",
    category: "Style",
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 3,
    keywords: ["shopping bags", "cloth bags", "reusable bags sri lanka", "eco friendly bags"],
    cover: { handle: "dune-tote", image: 2 },
    summary: [
      "A good canvas tote does a full grocery run without splitting.",
      "One bag you keep using replaces a lot of single-use bags.",
      "Keep one by the door and one in your work bag so the habit sticks.",
    ],
    shop: { title: "Tote bags", href: "/categories/tote-bags", cta: "Shop all totes", noun: "Tote Bag" },
    faq: [
      {
        q: "Are cloth bags better than plastic bags?",
        a: "A strong cloth or canvas bag replaces a large number of single-use plastic bags over its life, as long as you actually reuse it. The more often you carry it, the better the trade.",
      },
      {
        q: "Can a canvas tote carry heavy groceries?",
        a: "A well-made cotton canvas tote with reinforced handles handles a normal grocery run easily. Spread heavy items across the base.",
      },
    ],
    Body: () => (
      <>
        <P>
          Plastic shopping bags are handy for about ten minutes. A good canvas tote is handy for
          years. Here is why it is worth making the switch.
        </P>
        <Section title="Why canvas">
          <Compare
            left={{
              title: "Canvas tote",
              points: [
                "Strong enough for a full grocery run",
                "Keeps its shape, so bottles stand upright",
                "Natural cotton fibre",
                "Lasts for years of daily use",
              ],
            }}
            right={{
              title: "Plastic bag",
              points: [
                "Splits at the handles when full",
                "Folds over, things roll out",
                "Single use for most people",
                "Ends up in the bin or the drain",
              ],
            }}
          />
        </Section>
        <Section title="Making the habit stick">
          <Steps
            items={[
              "Keep one tote in your work bag and one in the car or by the door.",
              "Pick a bag you actually like the look of. You will carry it more.",
              "Go for a size that fits your usual shop.",
            ]}
          />
          <Note title="Keep it looking new">
            See our <L href="/blog/how-to-care-for-canvas-tote-bag">canvas care guide</L>.
          </Note>
        </Section>
      </>
    ),
  },
]

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug)
