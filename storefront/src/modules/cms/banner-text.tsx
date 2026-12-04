import CtaLink from "./cta-link"
import { bannerColorClass, bannerColorVars } from "./banner-color"

/**
 * The one text layout for every category/store banner: right half on
 * tablet+desktop, vertically centred, left-aligned inside it. On phones it is
 * full width and sits at the bottom of the image.
 * Used by the built-in banner and by uploaded banners alike.
 */
export default function BannerText({
  eyebrow,
  title,
  subtext,
  ctaLabel,
  ctaHref,
  onImage = false,
  color,
  mobileColor,
}: {
  eyebrow?: string | null
  title?: string | null
  subtext?: string | null
  ctaLabel?: string | null
  ctaHref?: string | null
  onImage?: boolean
  color?: string | null
  mobileColor?: string | null
}) {
  const tone = onImage ? "text-white" : "text-black"
  const cls = (fallback: string) => bannerColorClass(fallback, color, mobileColor)
  const tinted = !!(color || mobileColor)
  return (
    <div className="absolute inset-0 z-[2] flex items-end md:items-center pb-10 md:pb-0 pointer-events-none" style={bannerColorVars(color, mobileColor)}>
      <div className="content-container max-w-[1440px] mx-auto w-full px-6 md:px-16 flex md:justify-end">
        <div className="w-full md:w-1/2 text-left">
          {eyebrow && <p className={`text-base md:text-xl font-medium ${cls(onImage ? "text-white/90" : "text-gray-900")}`}>{eyebrow}</p>}
          {title && <h2 className={`text-5xl md:text-7xl lg:text-8xl font-semibold tracking-tight leading-[1.02] mt-1 ${cls(tone)}`}>{title}</h2>}
          {subtext && (
            <p className={`text-base md:text-lg mt-4 max-w-md ${cls(onImage ? "text-white/90" : "text-gray-700")} ${tinted ? "opacity-[0.85]" : ""}`}>
              {subtext}
            </p>
          )}
          {ctaLabel && ctaHref && (
            <CtaLink href={ctaHref} className="pointer-events-auto mt-6 inline-flex items-center bg-black text-white px-7 py-3 rounded-full text-xs md:text-sm font-bold tracking-widest uppercase hover:bg-gray-800 transition-colors">
              {ctaLabel}
            </CtaLink>
          )}
        </div>
      </div>
    </div>
  )
}
