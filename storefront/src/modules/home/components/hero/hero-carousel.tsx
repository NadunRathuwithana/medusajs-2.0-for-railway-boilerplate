"use client"

import { getImageProps } from "next/image"
import { useCallback, useEffect, useRef, useState } from "react"
import { clx } from "@medusajs/ui"
import CtaLink from "@modules/cms/cta-link"
import { HERO_SIZE } from "@modules/cms/hero-size"
import { bannerColorClass, bannerColorVars } from "@modules/cms/banner-color"

export type Slide = {
  mobile: string
  tablet: string
  desktop: string
  alt: string
  // Live text over the image: crisp, translatable and readable by screen readers.
  // Slide 1 already carries its headline in the artwork, so it only gets the button.
  eyebrow?: string
  title?: string
  subtext?: string
  // Text colour from the CMS (#RRGGBB); white when unset.
  color?: string
  // Phone-only text colour (< 768px); falls back to `color`.
  mobileColor?: string
  cta?: string
  href?: string
}

// Slide 1 keeps the original per-breakpoint crops. Slides 2-3 reuse the two
// photos that used to live in the "CARDLE - ELEVATING THE EVERYDAY CARRY"
// grid — that section is shrinking to a compact strip at the end of the
// page and no longer needs its own large images, so these are free to
// become hero slides instead of sitting unused or duplicated.
export const DEFAULT_SLIDES: Slide[] = [
  {
    mobile: "/home/cardle-premium-cotton-tote-bag-sri-lanka-mobile.jpg",
    tablet: "/home/cardle-premium-cotton-tote-bag-sri-lanka-tablet.jpg",
    desktop: "/home/cardle-premium-cotton-tote-bag-sri-lanka.jpg",
    alt: "Cardle handcrafted cotton tote bags – shop Sri Lanka's premium make-to-order bags",
    cta: "Shop the collection",
    href: "/store",
  },
  {
    mobile: "/home/cardle-uncompromising-craftsmanship.jpg",
    tablet: "/home/cardle-uncompromising-craftsmanship.jpg",
    desktop: "/home/cardle-uncompromising-craftsmanship.jpg",
    alt: "Cardle uncompromising craftsmanship – zero-stretch canvas engineering",
    eyebrow: "Uncompromising craftsmanship",
    title: "Zero-stretch canvas, built to last",
    cta: "Shop totes",
    href: "/store",
  },
  {
    mobile: "/home/cardle-status-meets-utility-tote-bag.jpg",
    tablet: "/home/cardle-status-meets-utility-tote-bag.jpg",
    desktop: "/home/cardle-status-meets-utility-tote-bag.jpg",
    alt: "Cardle – where status meets utility, quiet luxury everyday carry",
    eyebrow: "Status meets utility",
    title: "Quiet luxury for everyday carry",
    cta: "Explore the range",
    href: "/store",
  },
]

const AUTOPLAY_MS = 5500
// Swipe must clear this many px horizontally, and stay mostly horizontal,
// before it's treated as a slide change rather than an incidental touch/scroll.
const SWIPE_THRESHOLD_PX = 50

const HeroCarousel = ({ slides: SLIDES = DEFAULT_SLIDES }: { slides?: Slide[] }) => {
  const [index, setIndex] = useState(0)
  // Paused only while a finger is on the slide (so a swipe isn't fought by autoplay).
  const [isPaused, setIsPaused] = useState(false)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  // Set when a touch turned into a swipe, so the slide link doesn't also fire.
  const swiped = useRef(false)

  const goTo = useCallback((next: number) => {
    setIndex(((next % SLIDES.length) + SLIDES.length) % SLIDES.length)
  }, [])

  // No autoplay for people who asked the OS for reduced motion; pause on hover/focus.
  const [reduceMotion, setReduceMotion] = useState(false)
  const [hovered, setHovered] = useState(false)
  useEffect(() => {
    try {
      setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    } catch {}
  }, [])

  useEffect(() => {
    if (isPaused || hovered || reduceMotion || SLIDES.length <= 1) return
    // Restarts on every slide change, so a manual arrow/swipe/dot gets a full
    // AUTOPLAY_MS before the next auto advance.
    const timer = setTimeout(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length)
    }, AUTOPLAY_MS)
    return () => clearTimeout(timer)
  }, [isPaused, hovered, reduceMotion, index])

  const onTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true)
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    swiped.current = false
  }

  const onTouchEnd = (e: React.TouchEvent) => {
    setIsPaused(false)
    if (!touchStart.current) return
    const dx = e.changedTouches[0].clientX - touchStart.current.x
    const dy = e.changedTouches[0].clientY - touchStart.current.y
    touchStart.current = null

    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy)) {
      return // too small, or more vertical (a scroll) than horizontal
    }
    swiped.current = true
    goTo(index + (dx < 0 ? 1 : -1))
  }

  return (
    <div
      className={`group ${HERO_SIZE} bg-[#e5e5e5]`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
     onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocus={() => setHovered(true)} onBlur={() => setHovered(false)}>
      {SLIDES.map((slide, i) => (
        <div
          key={`${slide.desktop}-${i}`}
          aria-hidden={i !== index}
          className={clx(
            "absolute inset-0 transition-opacity duration-1000 ease-in-out",
            i === index ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
          )}
        >
          {/* Whole slide is clickable when it has a link */}
          {slide.href && (
            <CtaLink
              href={slide.href}
              aria-label={slide.title || slide.alt}
              tabIndex={i === index ? 0 : -1}
              className="absolute inset-0 z-[1]"
              onClickCapture={(e) => {
                if (swiped.current) {
                  e.preventDefault()
                  e.stopPropagation()
                  swiped.current = false
                }
              }}
            />
          )}
          <HeroPicture slide={slide} eager={i === 0} />
        </div>
      ))}

      {/* Live text and call to action for the active slide */}
      <div className="absolute inset-x-0 bottom-16 z-20 flex flex-col items-center px-6 text-center pointer-events-none" style={bannerColorVars(SLIDES[index].color, SLIDES[index].mobileColor)}>
        {SLIDES[index].eyebrow && (
          <span className={`uppercase tracking-[0.3em] text-xs font-semibold mb-2 ${bannerColorClass("text-white/90", SLIDES[index].color, SLIDES[index].mobileColor)}`}>
            {SLIDES[index].eyebrow}
          </span>
        )}
        {SLIDES[index].title && (
          <p className={`text-2xl md:text-4xl font-semibold tracking-tight mb-4 max-w-2xl ${bannerColorClass("text-white", SLIDES[index].color, SLIDES[index].mobileColor)}`}>
            {SLIDES[index].title}
          </p>
        )}
        {SLIDES[index].subtext && (
          <p
            className={`text-sm md:text-base max-w-xl mb-5 -mt-2 ${bannerColorClass("text-white/90", SLIDES[index].color, SLIDES[index].mobileColor)} ${SLIDES[index].color || SLIDES[index].mobileColor ? "opacity-[0.85]" : ""}`}
          >
            {SLIDES[index].subtext}
          </p>
        )}
        {SLIDES[index].cta && SLIDES[index].href && (
          <CtaLink
            href={SLIDES[index].href!}
            className="pointer-events-auto inline-flex items-center bg-white text-black px-7 py-3 rounded-full text-xs md:text-sm font-bold tracking-widest uppercase hover:bg-gray-200 transition-colors"
          >
            {SLIDES[index].cta}
          </CtaLink>
        )}
      </div>

      {/* Prev / next arrows (tablet & desktop; mobile swipes) */}
      {SLIDES.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous slide"
            className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-black/20 hover:bg-black/35 text-white items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-300"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next slide"
            className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-black/20 hover:bg-black/35 text-white items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-300"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 18l6-6-6-6" /></svg>
          </button>
        </>
      )}

      {/* Dot navigation */}
      {SLIDES.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {SLIDES.map((slide, i) => (
            <button
              key={`${slide.desktop}-${i}`}
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === index}
              // 24px-tall invisible hit area (tap-target guideline); the visible
              // dot inside is unchanged, and -mx-1 cancels the extra padding.
              className="tap group/dot -mx-1 flex h-6 items-center px-1"
            >
              <span
                className={clx(
                  "block h-1.5 rounded-full transition-all duration-300",
                  i === index ? "w-6 bg-white" : "w-1.5 bg-white/50 group-hover/dot:bg-white/75"
                )}
              />
            </button>
          ))}
        </div>
      )}

      {/* The homepage had no <h1> at all — every heading jumped straight to
          H2 ("Popular Right Now", etc). Visually hidden since the hero
          image already carries the visual message; this exists purely so
          the page has exactly one, meaningful top-level heading. */}
      <h1 className="sr-only">Cardle – Premium Cotton Tote Bags, Handcrafted in Sri Lanka</h1>
    </div>
  )
}

export default HeroCarousel


/**
 * One <picture> per slide: the browser downloads only the crop for its
 * breakpoint (three priority <Image>s preloaded all three on every device).
 */
function HeroPicture({ slide, eager }: { slide: { mobile: string; tablet: string; desktop: string; alt: string }; eager: boolean }) {
  const common = { alt: slide.alt, fill: true, sizes: "100vw" } as const
  const { props: { srcSet: m } } = getImageProps({ ...common, src: slide.mobile })
  const { props: { srcSet: t } } = getImageProps({ ...common, src: slide.tablet })
  const { props: d } = getImageProps({ ...common, src: slide.desktop })
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={m} sizes="100vw" />
      <source media="(max-width: 1023px)" srcSet={t} sizes="100vw" />
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img
        {...d}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        className="absolute inset-0 w-full h-full object-cover object-top"
      />
    </picture>
  )
}
