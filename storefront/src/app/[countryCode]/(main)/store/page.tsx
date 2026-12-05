import { canonical } from "@lib/util/site"
import { Metadata } from "next"

import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import StoreTemplate from "@modules/store/templates"

export const metadata: Metadata = {
  alternates: { canonical: canonical("/store") },
  title: { absolute: "Buy Tote Bags & Canvas Bags Online in Sri Lanka | Cardle" },
  description: "Shop all Cardle bags: handmade canvas tote bags, duffel bags and crossbody bags, made to order in Sri Lanka with island-wide delivery.",
}

type Params = {
  searchParams: Promise<{
    sortBy?: SortOptions
  }>
  params: Promise<{
    countryCode: string
  }>
}

export default async function StorePage({ searchParams, params }: Params) {
  // Next.js 15 made these Promises — destructuring them directly (as this
  // used to) still worked via a deprecation-warned compatibility shim, but
  // that shim is going away, so it was one Next.js upgrade away from every
  // sortBy value silently coming back undefined.
  const { sortBy } = await searchParams
  const { countryCode } = await params

  return <StoreTemplate sortBy={sortBy} countryCode={countryCode} />
}
