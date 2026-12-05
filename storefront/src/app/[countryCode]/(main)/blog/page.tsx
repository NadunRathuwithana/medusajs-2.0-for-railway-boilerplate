import { Metadata } from "next"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import BreadcrumbJsonLd from "@modules/seo/components/breadcrumb-json-ld"
import { POSTS } from "@modules/blog/posts"
import { REGION_URL, jsonLdScript } from "@lib/util/seo"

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

const fmt = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

export default function BlogIndex() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${REGION_URL}/blog#blog`,
    name: "Cardle Blog",
    url: `${REGION_URL}/blog`,
    publisher: { "@id": "https://cardle.lk/#organization" },
    blogPost: POSTS.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${REGION_URL}/blog/${p.slug}`,
      datePublished: p.published,
    })),
  }

  return (
    <div className="py-24 max-w-5xl mx-auto px-6 sm:px-8 lg:px-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(schema)} />
      <BreadcrumbJsonLd items={[{ name: "Home", url: REGION_URL }, { name: "Blog", url: `${REGION_URL}/blog` }]} />
      <div className="mb-16 border-b border-gray-200 pb-8">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight mb-4">Cardle Blog</h1>
        <p className="text-gray-500 text-lg">Guides on choosing, buying and caring for your bags.</p>
      </div>
      <ul className="flex flex-col gap-10">
        {POSTS.map((p) => (
          <li key={p.slug} className="border-b border-gray-100 pb-10">
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              <LocalizedClientLink href={`/blog/${p.slug}`} className="hover:underline underline-offset-4">
                {p.title}
              </LocalizedClientLink>
            </h2>
            <p className="text-sm text-gray-500 mb-3">
              <time dateTime={p.published}>{fmt(p.published)}</time> · {p.readMinutes} min read
            </p>
            <p className="text-gray-700 text-lg leading-relaxed">{p.description}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
