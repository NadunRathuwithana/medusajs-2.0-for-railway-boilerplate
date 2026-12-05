import Image from "next/image"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import type { BlogPost } from "@modules/blog/posts"

export const fmtDate = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })

const zoom =
  "object-cover group-hover:scale-105 transition-transform duration-[1500ms] ease-[cubic-bezier(0.25,1,0.5,1)]"

export function Meta({ post, light = false }: { post: BlogPost; light?: boolean }) {
  return (
    <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${light ? "text-white/70" : "text-gray-600"}`}>
      {post.category} <span className="mx-1.5">·</span> {post.readMinutes} min read
    </p>
  )
}

/** Large lead story for the top of the blog index. */
export function FeaturedPostCard({ post, cover }: { post: BlogPost; cover: string | null }) {
  return (
    <LocalizedClientLink href={`/blog/${post.slug}`} className="group grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 items-center">
      <div className="relative aspect-[4/3] lg:aspect-[5/4] overflow-hidden rounded-3xl bg-gray-100">
        {cover && <Image src={cover} alt={post.title} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className={zoom} />}
      </div>
      <div className="flex flex-col gap-5">
        <Meta post={post} />
        <h2 className="text-3xl md:text-5xl font-bold tracking-tighter leading-[1.05] text-[#111111] group-hover:underline decoration-2 underline-offset-[6px]">
          {post.title}
        </h2>
        <p className="text-gray-600 text-lg leading-relaxed max-w-xl">{post.description}</p>
        <span className="contrast-btn self-start text-sm font-semibold">Read the guide</span>
      </div>
    </LocalizedClientLink>
  )
}

/** Standard card for the grid and "keep reading". */
export function PostCard({
  post,
  cover,
  headingLevel = 2,
  wide = false,
}: {
  post: BlogPost
  cover: string | null
  headingLevel?: 2 | 3
  wide?: boolean
}) {
  const H = headingLevel === 2 ? "h2" : "h3"
  return (
    <LocalizedClientLink href={`/blog/${post.slug}`} className="group flex flex-col gap-4">
      <div className={`relative overflow-hidden rounded-3xl bg-gray-100 ${wide ? "aspect-[4/5] lg:aspect-[4/3]" : "aspect-[4/5]"}`}>
        {cover && (
          <Image
            src={cover}
            alt={post.title}
            fill
            sizes={wide ? "(max-width: 640px) 100vw, 50vw" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
            className={`${zoom} object-[50%_30%]`}
          />
        )}
      </div>
      <div className="flex flex-col gap-2.5">
        <Meta post={post} />
        <H className="text-xl md:text-2xl font-bold tracking-tight leading-snug text-[#111111] group-hover:underline decoration-2 underline-offset-4">
          {post.title}
        </H>
        <p className="text-gray-600 leading-relaxed line-clamp-2">{post.description}</p>
      </div>
    </LocalizedClientLink>
  )
}
