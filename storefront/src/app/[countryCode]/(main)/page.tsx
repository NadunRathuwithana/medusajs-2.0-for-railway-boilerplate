import { canonical } from "@lib/util/site"
import { Metadata } from "next"
import { notFound } from "next/navigation"

import Hero from "@modules/home/components/hero"
import PopularProducts from "@modules/home/components/popular-products"
import FeatureGrid from "@modules/home/components/feature-grid"
import WideBanner from "@modules/home/components/wide-banner"
import AllProducts from "@modules/home/components/all-products"
import { getCollectionsWithProducts } from "@lib/data/collections"
import { getRegion } from "@lib/data/regions"

import OrganisationJsonLd from "@modules/seo/components/organisation-json-ld"
import WebsiteJsonLd from "@modules/seo/components/website-json-ld"

export const metadata: Metadata = {
  alternates: { canonical: canonical("") },
  // Absolute: bypasses the root layout's `%s | Cardle Sri Lanka` template —
  // this string already carries full branding, so letting the template
  // apply on top would double it up ("... | Shop Online | Cardle Sri Lanka").
  title: { absolute: "Tote Bags Sri Lanka | Handmade Canvas Bags Online – Cardle" },
  description:
    "Shop handmade tote bags, duffel bags and crossbody bags in Sri Lanka. Cotton canvas, made to order, island-wide delivery and cash on delivery.",
}

export default async function Home({
  params,
  searchParams,
}: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { countryCode } = await params
  // Scanner requests like /apple-touch-icon.png, /sitemap_index.xml or /api
  // land here as a "country code" (the middleware skips file-like paths) and
  // each one used to fire the full homepage backend fetch, then error.
  if (!/^[a-z]{2}$/i.test(countryCode)) notFound()
  const { page } = await searchParams
  const pageNumber = page ? parseInt(page) : 1

  // In parallel: they don't depend on each other.
  const [collections, region] = await Promise.all([
    getCollectionsWithProducts(countryCode),
    getRegion(countryCode),
  ])

  // Previously `return null` here — a slow/failing backend call silently
  // rendered a blank page below the header, with no visible error. Throwing
  // lets the new error.tsx in this route group show a real "something went
  // wrong, retry" state instead.
  if (!collections || !region) {
    throw new Error(
      `Failed to load homepage data for region "${countryCode}" — collections or region came back empty.`
    )
  }

  return (
    <>
      <OrganisationJsonLd />
      <WebsiteJsonLd />
      <Hero />
      <div className="flex flex-col gap-16 small:gap-24 py-16 small:py-24">
        <PopularProducts countryCode={countryCode} collectionHandle="featured" />
        <PopularProducts countryCode={countryCode} title="New Arrivals" collectionHandle="new-arrivals" />
        <WideBanner />
        <AllProducts countryCode={countryCode} page={pageNumber} />
        <FeatureGrid />
      </div>
    </>
  )
}
