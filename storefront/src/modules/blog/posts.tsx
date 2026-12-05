import { ReactNode } from "react"
import BagTable, { byType } from "@modules/blog/components/bag-table"
import { FaqItem, L, P, Section, UL } from "@modules/blog/components/prose"

// Blog posts. Facts about Cardle (delivery, returns, care, materials) must
// match the policy pages: /shipping, /returns, /faq. Prices and sizes are
// never typed here; BagTable reads them live from the catalog.

export type BlogPost = {
  slug: string
  title: string
  /** <title> tag, max ~60 chars */
  seoTitle: string
  description: string
  published: string
  updated: string
  readMinutes: number
  keywords: string[]
  faq: FaqItem[]
  Body: (props: { countryCode: string }) => ReactNode
}

const DELIVERY =
  "Cardle delivers island-wide in Sri Lanka for LKR 500, usually within 3–10 working days."

export const POSTS: BlogPost[] = [
  {
    slug: "tote-bag-prices-sri-lanka",
    title: "Tote Bag Prices in Sri Lanka: What Your Money Actually Gets You",
    seoTitle: "Tote Bag Prices in Sri Lanka (2026 Guide) | Cardle",
    description:
      "How much does a good tote bag cost in Sri Lanka? What changes the price, what to check before you buy, and live prices for every Cardle bag.",
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 5,
    keywords: ["tote bag price in sri lanka", "tote bags sri lanka", "canvas tote bag price"],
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
              <><strong>Fabric weight.</strong> Thin cotton feels soft in the shop but sags and wears through at the corners. Heavier cotton canvas holds its shape and survives daily use.</>,
              <><strong>Handles and stitching.</strong> Handles that are box-stitched or reinforced where they meet the bag are what stop a tote tearing when it is full.</>,
              <><strong>Pockets, zips and lining.</strong> Every extra pocket or closure is more cutting and sewing time.</>,
              <><strong>Made to order vs mass produced.</strong> Small-batch, handmade bags cost more per piece than factory runs, but you are not paying for unsold stock.</>,
              <><strong>Imported vs local.</strong> Branded totes bought through global shopping sites often end up costing far more once international shipping and import charges are added.</>,
            ]}
          />
        </Section>
        <Section title="Current Cardle prices">
          <P>
            Every Cardle bag is handmade in Sri Lanka from cotton canvas or textured fabrics. These
            prices come straight from the store, so they are always current.
          </P>
          <BagTable countryCode={countryCode} caption="All Cardle bags, cheapest first (prices in LKR)" />
        </Section>
        <Section title="What to check before you buy any tote">
          <UL
            items={[
              "The size in inches or centimetres, not just 'large' or 'medium'.",
              "Strap drop: how far the handle hangs. Around 10 inches or more fits over the shoulder comfortably.",
              "How the handles are attached to the body of the bag.",
              "Whether there is an inner pocket for keys and your phone.",
              "The return or exchange policy, in case the size is not right.",
            ]}
          />
          <P>
            Not sure which size you need? Read our <L href="/blog/how-to-choose-a-tote-bag">tote bag size guide</L>,
            or go straight to the <L href="/categories/tote-bags">tote bag collection</L>.
          </P>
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
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 5,
    keywords: ["tote bag size guide", "best tote bag for work", "canvas tote bag sri lanka"],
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
        <Section title="1. Start with what goes inside">
          <UL
            items={[
              <><strong>Phone, wallet, keys, water bottle:</strong> a compact tote around 13 x 13 inches is plenty.</>,
              <><strong>Laptop, notebooks, lunch box:</strong> go for 15 inches wide or more, and measure your laptop sleeve first.</>,
              <><strong>Groceries or a beach day:</strong> pick the widest base you can find so things stand upright.</>,
            ]}
          />
        </Section>
        <Section title="2. Pick the fabric">
          <UL
            items={[
              <><strong>Cotton canvas:</strong> the classic. Strong, structured and gets better with use. Best all-rounder.</>,
              <><strong>Corduroy:</strong> soft ribbed texture with a more casual, cosy look.</>,
              <><strong>Bouclé:</strong> looped, textured fabric that feels soft and looks dressier.</>,
            ]}
          />
        </Section>
        <Section title="3. Check the straps">
          <P>
            Shoulder carry needs a longer strap drop, roughly 10 inches or more. If you want to wear it
            across your body, look for an adjustable strap instead. Cardle lists the strap length in the
            "Description &amp; Fit" section of each product page.
          </P>
        </Section>
        <Section title="4. Compare the sizes">
          <BagTable countryCode={countryCode} filter={byType("Tote Bag")} caption="Cardle tote bags with live sizes and prices" />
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
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 3,
    keywords: ["how to clean canvas tote bag", "canvas bag care", "tote bag washing"],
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
          <UL
            items={[
              "Shake out crumbs and sand, then brush off dry dirt with a soft brush.",
              "Wipe marks with a damp cloth. Work from the outside of the stain inwards.",
              "For a stubborn spot, a drop of mild soap on the cloth, then wipe again with clean water.",
            ]}
          />
        </Section>
        <Section title="What not to do">
          <UL
            items={[
              "Do not machine wash or tumble dry.",
              "Do not soak the whole bag.",
              "Do not use bleach or strong stain removers.",
              "Do not leave it in strong direct sunlight for long periods.",
            ]}
          />
        </Section>
        <Section title="Drying and storing in a humid climate">
          <P>
            Sri Lanka is humid, so never store a damp bag. Let it air dry fully in a shaded, airy spot,
            stuffed with a towel or paper so it keeps its shape. Store it somewhere dry, not in a sealed
            plastic bag.
          </P>
          <P>
            More questions? Our <L href="/faq">FAQ</L> covers care, delivery and returns.
          </P>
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
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 4,
    keywords: ["duffel bag sri lanka", "travel bag sri lanka", "gym bag", "weekender bag"],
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
              <><strong>Duffel:</strong> fastest to pack, fits easily on buses, trains and in a car boot. Best for one to three nights and the gym.</>,
              <><strong>Backpack:</strong> better if you will walk a lot with it on your back all day.</>,
              <><strong>Suitcase:</strong> for longer trips and flights where wheels matter.</>,
            ]}
          />
        </Section>
        <Section title="What to look for">
          <UL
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
          <BagTable countryCode={countryCode} filter={byType("Duffel Bag")} caption="Cardle duffel bags" />
          <P>
            See the full <L href="/categories/duffel-bags">duffel bag collection</L>. {DELIVERY}
          </P>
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
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 3,
    keywords: ["crossbody bags sri lanka", "crossbody bag vs tote", "sling bag"],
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
        <Section title="The short answer">
          <UL
            items={[
              <><strong>Pick a crossbody</strong> when you want your hands free and only carry the essentials: phone, wallet, keys, sunglasses.</>,
              <><strong>Pick a tote</strong> when you carry more: a laptop, books, a water bottle, shopping.</>,
            ]}
          />
        </Section>
        <Section title="Side by side">
          <UL
            items={[
              "Comfort: a crossbody spreads weight across your body. A heavy tote on one shoulder gets tiring.",
              "Security: a crossbody stays in front of you. A tote is open at the top.",
              "Capacity: a tote wins easily.",
              "Style: a tote reads relaxed or work-ready. A crossbody reads casual and travel-ready.",
            ]}
          />
        </Section>
        <Section title="Cardle crossbody bags">
          <BagTable countryCode={countryCode} filter={byType("Crossbody Bag")} caption="Cardle crossbody bags" />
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
    published: "2026-12-05",
    updated: "2026-12-05",
    readMinutes: 3,
    keywords: ["shopping bags", "cloth bags", "reusable bags sri lanka", "eco friendly bags"],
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
          <UL
            items={[
              "It is strong enough for a full grocery run and does not split at the handles.",
              "It keeps its shape, so bottles and boxes stand upright.",
              "It is made from cotton, a natural fibre.",
              "One bag you like and keep using replaces a lot of single-use bags.",
            ]}
          />
        </Section>
        <Section title="Making the habit stick">
          <UL
            items={[
              "Keep one tote in your work bag and one in the car or by the door.",
              "Pick a bag you actually like the look of. You will carry it more.",
              "Go for a size that fits your usual shop.",
            ]}
          />
          <P>
            Find one you like in the <L href="/categories/tote-bags">tote bag collection</L>, and see the{" "}
            <L href="/blog/how-to-care-for-canvas-tote-bag">care guide</L> to keep it looking new.
          </P>
        </Section>
      </>
    ),
  },
]

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug)
