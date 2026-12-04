import { optimizedSrcSet } from "@modules/cms/img"
import { getCms } from "@lib/data/cms"
import CtaLink from "./cta-link"
import BannerText from "./banner-text"
import { HERO_SIZE, HERO_IMG } from "./hero-size"
import { bannerColorClass, bannerColorVars } from "./banner-color"

/**
 * Top banner of a page. Uses the first active CMS banner for `pageKey`;
 * otherwise renders `fallback` (the page's original built-in banner).
 */
export default async function PageBanner({
  pageKey,
  fallback,
}: {
  pageKey: "store" | "collection" | "about" | `category:${string}`
  fallback: React.ReactNode
}) {
  const { banners } = await getCms()
  const b = banners.find((x) => x.placement === "page" && x.page_key === pageKey && x.image_desktop)
  if (!b) return <>{fallback}</>

  const alt = b.alt || b.title || "Cardle"
  const isCategory = pageKey === "store" || pageKey.startsWith("category:")
  if (isCategory) {
    // Category banner: shorter, text on the LEFT over the image.
    return (
      <section className={`${HERO_SIZE} bg-[#e5e5e5]`}>
        <picture>
          {b.image_mobile && <source media="(max-width: 767px)" srcSet={optimizedSrcSet(b.image_mobile)} sizes="100vw" />}
          {b.image_tablet && <source media="(max-width: 1023px)" srcSet={optimizedSrcSet(b.image_tablet)} sizes="100vw" />}
          <img src={b.image_desktop!} srcSet={optimizedSrcSet(b.image_desktop)} sizes="100vw" alt={alt} className={HERO_IMG} loading="eager" fetchPriority="high" />
        </picture>
        {b.cta_href && (
          <CtaLink href={b.cta_href} aria-label={b.title || b.alt || "Open"} className="absolute inset-0 z-[1]" />
        )}
        {(b.title || b.eyebrow || b.body || b.cta_label) && (
          <BannerText eyebrow={b.eyebrow} title={b.title} subtext={b.body} ctaLabel={b.cta_label} ctaHref={b.cta_href} color={b.text_color} mobileColor={b.text_color_mobile} onImage />
        )}
      </section>
    )
  }
  return (
    <section className={`${HERO_SIZE} bg-[#e5e5e5] flex flex-col items-center justify-center`}>
      <picture>
        {b.image_mobile && <source media="(max-width: 767px)" srcSet={optimizedSrcSet(b.image_mobile)} sizes="100vw" />}
        {b.image_tablet && <source media="(max-width: 1023px)" srcSet={optimizedSrcSet(b.image_tablet)} sizes="100vw" />}
        <img src={b.image_desktop!} srcSet={optimizedSrcSet(b.image_desktop)} sizes="100vw" alt={alt} className={HERO_IMG} loading="eager" fetchPriority="high" />
      </picture>
      {b.cta_href && (
        <CtaLink href={b.cta_href} aria-label={b.title || b.alt || "Open"} className="absolute inset-0 z-[1]" />
      )}
      {(b.title || b.eyebrow || b.body || b.cta_label) && (
        <div
          className="absolute inset-0 z-[2] pointer-events-none bg-gradient-to-t from-black/50 via-black/10 to-transparent md:bg-none md:bg-black/25 flex flex-col items-center justify-end md:justify-center text-center px-6 pb-10 md:pb-0"
          style={bannerColorVars(b.text_color, b.text_color_mobile)}
        >
          {b.eyebrow && <span className={`uppercase tracking-[0.3em] text-xs font-semibold mb-2 ${bannerColorClass("text-white/90", b.text_color, b.text_color_mobile)}`}>{b.eyebrow}</span>}
          {b.title && <h1 className={`text-3xl md:text-5xl font-semibold tracking-tight mb-4 max-w-3xl ${bannerColorClass("text-white", b.text_color, b.text_color_mobile)}`}>{b.title}</h1>}
          {b.body && <p className={`text-sm md:text-lg max-w-xl mb-5 ${bannerColorClass("text-white/90", b.text_color, b.text_color_mobile)} ${b.text_color || b.text_color_mobile ? "opacity-[0.85]" : ""}`}>{b.body}</p>}
          {b.cta_label && b.cta_href && (
            <CtaLink href={b.cta_href} className="pointer-events-auto inline-flex items-center bg-white text-black px-7 py-3 rounded-full text-xs md:text-sm font-bold tracking-widest uppercase hover:bg-gray-200 transition-colors">
              {b.cta_label}
            </CtaLink>
          )}
        </div>
      )}
    </section>
  )
}
