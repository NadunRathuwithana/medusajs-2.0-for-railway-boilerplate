import { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import BreadcrumbJsonLd from "@modules/seo/components/breadcrumb-json-ld"
import { Faq } from "@modules/blog/components/prose"
import { POSTS, getPost } from "@modules/blog/posts"
import { ShopStrip, byType, getCoverUrl } from "@modules/blog/components/bag-table"
import { Meta, PostCard, fmtDate } from "@modules/blog/components/post-card"
import { OnThisPage, ReadingProgress } from "@modules/blog/components/reading-aids"
import { ORG_ID, REGION_URL, jsonLdScript } from "@lib/util/seo"

type Props = { params: Promise<{ countryCode: string; slug: string }> }

// Live prices inside posts refresh with the product cache.
export const revalidate = 3600

export function generateStaticParams() {
  return POSTS.map((p) => ({ countryCode: "lk", slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, countryCode } = await params
  const post = getPost(slug)
  if (!post) notFound()
  const url = `${REGION_URL}/blog/${post.slug}`
  const cover = await getCoverUrl(countryCode, post.cover)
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
      images: [{ url: cover || "/cardle-cotton-tote-bags-sri-lanka-preview.jpg", alt: post.title }],
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug, countryCode } = await params
  const post = getPost(slug)
  if (!post) notFound()
  const url = `${REGION_URL}/blog/${post.slug}`
  const { Body } = post

  const related = POSTS.filter((p) => p.slug !== post.slug).slice(0, 3)
  const [cover, ...relatedCovers] = await Promise.all([
    getCoverUrl(countryCode, post.cover),
    ...related.map((p) => getCoverUrl(countryCode, p.cover)),
  ])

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
    articleSection: post.category,
    image: cover || "https://cardle.lk/cardle-cotton-tote-bags-sri-lanka-preview.jpg",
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

  return (
    <div className="w-full bg-white">
      <ReadingProgress />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(article)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(faq)} />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: REGION_URL },
          { name: "Blog", url: `${REGION_URL}/blog` },
          { name: post.title, url },
        ]}
      />

      <article>
        {/* Header: title beside the cover photo on desktop, stacked on mobile */}
        <header className="content-container pt-10 md:pt-16 pb-12 md:pb-20">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-gray-500">
            <LocalizedClientLink href="/blog" className="hover:text-[#111111] transition-colors">
              Blog
            </LocalizedClientLink>
            <span className="mx-2">/</span>
            <span>{post.category}</span>
          </nav>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <Meta post={post} />
              <h1 className="text-4xl md:text-6xl font-bold tracking-tighter leading-[1.02] text-[#111111]">
                {post.title}
              </h1>
              <p className="text-lg md:text-xl text-gray-600 leading-relaxed max-w-2xl">{post.description}</p>
              <div className="flex items-center gap-3 pt-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111111] text-sm font-bold text-white">
                  C
                </span>
                <div className="text-sm leading-tight">
                  <p className="font-semibold text-[#111111]">Cardle</p>
                  <p className="text-gray-500">
                    Updated <time dateTime={post.updated}>{fmtDate(post.updated)}</time>
                  </p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] lg:aspect-[4/5] overflow-hidden rounded-3xl bg-gray-100">
                {cover && (
                  <Image
                    src={cover}
                    alt={post.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover object-[50%_30%]"
                  />
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Body with a sticky "On this page" rail on wide screens */}
        <div className="content-container pb-20 md:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
            <aside className="hidden lg:block lg:col-span-3">
              <div className="sticky top-28">
                <OnThisPage />
              </div>
            </aside>
            <div id="post-body" className="lg:col-span-7 max-w-[680px]">
              <div className="mb-12 rounded-3xl border border-gray-200 p-6 md:p-8">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-4">In short</p>
                <ul className="flex flex-col gap-3 text-[16px] leading-relaxed text-[#111111]">
                  {post.summary.map((s) => (
                    <li key={s} className="flex gap-3">
                      <svg aria-hidden viewBox="0 0 20 20" className="mt-1 h-4 w-4 shrink-0" fill="none">
                        <path d="M4 10.5l4 4 8-9" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col gap-5 text-[17px] md:text-[18px] leading-[1.8] text-gray-700">
                <Body countryCode={countryCode} />
              </div>
              <Faq items={post.faq} />
            </div>
          </div>
        </div>
      </article>

      <ShopStrip
        countryCode={countryCode}
        filter={post.shop.noun ? byType(post.shop.noun) : undefined}
        title={post.shop.title}
        href={post.shop.href}
        cta={post.shop.cta}
      />

      <section className="bg-[#F5F3EF] py-16 md:py-24">
        <div className="content-container">
          <div className="flex items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-600 mb-3">Keep reading</p>
              <h2 className="text-3xl md:text-5xl font-bold uppercase tracking-tighter leading-none text-[#111111]">
                More guides
              </h2>
            </div>
            <LocalizedClientLink href="/blog" className="contrast-btn hidden sm:inline-flex text-sm font-semibold">
              All guides
            </LocalizedClientLink>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
            {related.map((p, i) => (
              <li key={p.slug}>
                <PostCard post={p} cover={relatedCovers[i]} headingLevel={3} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
