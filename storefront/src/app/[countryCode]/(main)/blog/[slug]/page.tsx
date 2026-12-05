import { Metadata } from "next"
import { notFound } from "next/navigation"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import BreadcrumbJsonLd from "@modules/seo/components/breadcrumb-json-ld"
import { Faq } from "@modules/blog/components/prose"
import { POSTS, getPost } from "@modules/blog/posts"
import { ORG_ID, REGION_URL, jsonLdScript } from "@lib/util/seo"

type Props = { params: Promise<{ countryCode: string; slug: string }> }

// Live prices inside posts refresh with the product cache.
export const revalidate = 3600

export function generateStaticParams() {
  return POSTS.map((p) => ({ countryCode: "lk", slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()
  const url = `${REGION_URL}/blog/${post.slug}`
  return {
    title: { absolute: post.seoTitle },
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.description,
      url,
      type: "article",
      siteName: "Cardle",
      publishedTime: post.published,
      modifiedTime: post.updated,
      images: [{ url: "/cardle-cotton-tote-bags-sri-lanka-preview.jpg", alt: "Cardle bags" }],
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  }
}

const fmt = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

export default async function BlogPostPage({ params }: Props) {
  const { slug, countryCode } = await params
  const post = getPost(slug)
  if (!post) notFound()
  const url = `${REGION_URL}/blog/${post.slug}`
  const { Body } = post

  const article = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.title,
    description: post.description,
    url,
    mainEntityOfPage: url,
    datePublished: post.published,
    dateModified: post.updated,
    inLanguage: "en-LK",
    keywords: post.keywords.join(", "),
    image: "https://cardle.lk/cardle-cotton-tote-bags-sri-lanka-preview.jpg",
    author: { "@type": "Organization", name: "Cardle", url: "https://cardle.lk" },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": `${REGION_URL}/blog#blog` },
  }
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: post.faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  }
  const related = POSTS.filter((p) => p.slug !== post.slug).slice(0, 3)

  return (
    <article className="py-24 max-w-3xl mx-auto px-6 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(article)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(faq)} />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: REGION_URL },
          { name: "Blog", url: `${REGION_URL}/blog` },
          { name: post.title, url },
        ]}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-gray-500 mb-6">
        <LocalizedClientLink href="/blog" className="hover:text-gray-900">Blog</LocalizedClientLink>
      </nav>
      <header className="mb-12 border-b border-gray-200 pb-8">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight mb-4">{post.title}</h1>
        <p className="text-gray-500 text-lg">
          By Cardle · <time dateTime={post.updated}>{fmt(post.updated)}</time> · {post.readMinutes} min read
        </p>
      </header>
      <div className="flex flex-col gap-10 text-gray-700 leading-relaxed text-lg">
        <Body countryCode={countryCode} />
        <Faq items={post.faq} />
      </div>
      <aside className="mt-16 border-t border-gray-200 pt-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">More guides</h2>
        <ul className="flex flex-col gap-3 text-lg">
          {related.map((p) => (
            <li key={p.slug}>
              <LocalizedClientLink href={`/blog/${p.slug}`} className="underline underline-offset-4 hover:text-gray-900">
                {p.title}
              </LocalizedClientLink>
            </li>
          ))}
        </ul>
      </aside>
    </article>
  )
}
