import { Metadata } from "next"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import BreadcrumbJsonLd from "@modules/seo/components/breadcrumb-json-ld"
import { POSTS } from "@modules/blog/posts"
import { getCoverUrl } from "@modules/blog/components/bag-table"
import { FeaturedPostCard, PostCard } from "@modules/blog/components/post-card"
import { REGION_URL, jsonLdScript } from "@lib/util/seo"

type Props = { params: Promise<{ countryCode: string }> }

export const metadata: Metadata = {
  title: { absolute: "Bag Guides & Tips | Cardle Blog Sri Lanka" },
  description:
    "Guides from Cardle on choosing, buying and caring for tote bags, duffel bags and crossbody bags in Sri Lanka.",
  alternates: { canonical: `${REGION_URL}/blog` },
  openGraph: {
    title: "Bag Guides & Tips | Cardle Blog",
    description: "Guides on choosing, buying and caring for tote, duffel and crossbody bags.",
    url: `${REGION_URL}/blog`,
    type: "website",
    siteName: "Cardle",
  },
}

export default async function BlogIndex({ params }: Props) {
  const { countryCode } = await params
  const covers = await Promise.all(POSTS.map((p) => getCoverUrl(countryCode, p.cover)))
  const [lead, ...rest] = POSTS

  const schema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${REGION_URL}/blog#blog`,
    name: "Cardle Blog",
    url: `${REGION_URL}/blog`,
    publisher: { "@id": "https://cardle.lk/#organization" },
    blogPost: POSTS.map((p, i) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${REGION_URL}/blog/${p.slug}`,
      datePublished: p.published,
      ...(covers[i] ? { image: covers[i] } : {}),
    })),
  }

  return (
    <div className="w-full bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(schema)} />
      <BreadcrumbJsonLd items={[{ name: "Home", url: REGION_URL }, { name: "Blog", url: `${REGION_URL}/blog` }]} />

      <header className="content-container pt-16 md:pt-24 pb-12 md:pb-16">
        <p className="text-xs font-bold tracking-[0.2em] text-gray-500 uppercase mb-4">The Cardle Journal</p>
        <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold uppercase tracking-tighter leading-[0.9] text-[#111111]">
          Guides &amp; stories
        </h1>
        <p className="mt-6 max-w-xl text-base md:text-lg text-gray-600 leading-relaxed">
          Straight answers on choosing, buying and caring for your bags, from the people who make them in Sri Lanka.
        </p>
      </header>

      <section className="content-container pb-16 md:pb-24">
        <FeaturedPostCard post={lead} cover={covers[0]} />
      </section>

      <section className="content-container pb-24 md:pb-32 border-t border-gray-200 pt-16 md:pt-20">
        <h2 className="sr-only">All guides</h2>
        {/* Editorial rhythm: two wide stories, then rows of three */}
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-x-6 gap-y-14">
          {rest.map((p, i) => (
            <li key={p.slug} className={i < 2 ? "lg:col-span-3" : "lg:col-span-2"}>
              <PostCard post={p} cover={covers[i + 1]} headingLevel={3} wide={i < 2} />
            </li>
          ))}
        </ul>
      </section>

      <section className="px-6 pb-24 md:pb-32">
        <div className="max-w-[1440px] mx-auto rounded-3xl bg-[#111111] px-8 py-16 md:px-16 md:py-24 text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-gray-400 uppercase mb-4">Handmade in Sri Lanka</p>
          <h2 className="text-3xl md:text-5xl font-bold uppercase tracking-tighter leading-tight text-white">
            Carry everything. Compromise nothing.
          </h2>
          <p className="mt-5 text-gray-400 text-sm md:text-base">Island-wide delivery. Cash on delivery available.</p>
          <LocalizedClientLink
            href="/store"
            className="mt-8 inline-flex rounded-full bg-white px-7 py-3 text-sm font-semibold text-[#111111] hover:bg-gray-200 transition-colors"
          >
            Shop all bags
          </LocalizedClientLink>
        </div>
      </section>
    </div>
  )
}
