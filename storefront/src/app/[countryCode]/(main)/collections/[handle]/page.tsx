import { Metadata } from "next"
import { notFound } from "next/navigation"

import {
  getCollectionByHandle,
  getCollectionsList,
} from "@lib/data/collections"
import { listRegions } from "@lib/data/regions"
import { StoreCollection, StoreRegion } from "@medusajs/types"
import CollectionTemplate from "@modules/collections/templates"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import BreadcrumbJsonLd from "@modules/seo/components/breadcrumb-json-ld"

type Props = {
  params: Promise<{ handle: string; countryCode: string }>
  searchParams: Promise<{
    page?: string
    sortBy?: SortOptions
  }>
}

export const PRODUCT_LIMIT = 12

export async function generateStaticParams() {
  const { collections } = await getCollectionsList()

  if (!collections) {
    return []
  }

  const countryCodes = await listRegions().then(
    (regions: StoreRegion[]) =>
      regions
        ?.map((r) => r.countries?.map((c) => c.iso_2))
        .flat()
        .filter(Boolean) as string[]
  )

  const collectionHandles = collections.map(
    (collection: StoreCollection) => collection.handle
  )

  const staticParams = countryCodes
    ?.map((countryCode: string) =>
      collectionHandles.map((handle: string | undefined) => ({
        countryCode,
        handle,
      }))
    )
    .flat()

  return staticParams
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params

  const collection = await getCollectionByHandle(params.handle)

  if (!collection) {
    notFound()
  }

  const title = `${collection.title} | Cardle`
  const description = `Shop Cardle's ${collection.title} collection – handmade bags made to order in Sri Lanka, with island-wide delivery.`
  const canonicalUrl = `https://cardle.lk/lk/collections/${params.handle}`

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      images: [{ url: "/cardle-cotton-tote-bags-sri-lanka-preview.jpg", alt: "Cardle cotton tote bags" }],
      title,
      description,
      type: "website",
      url: canonicalUrl,
      siteName: "Cardle",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  } as Metadata
}

export default async function CollectionPage(props: Props) {
  const params = await props.params
  const searchParams = await props.searchParams

  const { sortBy, page } = searchParams

  const collection = await getCollectionByHandle(params.handle).then(
    (collection: StoreCollection) => collection
  )

  if (!collection) {
    notFound()
  }

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://cardle.lk/lk" },
          { name: "Collections", url: "https://cardle.lk/lk/store" },
          { name: collection.title, url: `https://cardle.lk/lk/collections/${params.handle}` },
        ]}
      />
      <CollectionTemplate
        collection={collection}
        page={page}
        sortBy={sortBy}
        countryCode={params.countryCode}
      />
    </>
  )
}
