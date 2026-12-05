import { Metadata } from "next"
import { notFound } from "next/navigation"

import ProductTemplate from "@modules/products/templates"
import { getRegion, listRegions } from "@lib/data/regions"
import { getProductByHandle, getProductsList } from "@lib/data/products"
import ProductJsonLd from "@modules/seo/components/product-json-ld"
import BreadcrumbJsonLd from "@modules/seo/components/breadcrumb-json-ld"
import {
  REGION_URL,
  primaryCategory,
  productSeoDescription,
  productSeoTitle,
  productTypeLabel,
} from "@lib/util/seo"

type Props = {
  params: Promise<{ countryCode: string; handle: string }>
}

export async function generateStaticParams() {
  const countryCodes = await listRegions().then(
    (regions) =>
      regions
        ?.map((r) => r.countries?.map((c) => c.iso_2))
        .flat()
        .filter(Boolean) as string[]
  )

  if (!countryCodes) {
    return null
  }

  const products = await Promise.all(
    countryCodes.map((countryCode) => {
      return getProductsList({ countryCode })
    })
  ).then((responses) =>
    responses.map(({ response }) => response.products).flat()
  )

  const staticParams = countryCodes
    ?.map((countryCode) =>
      products.map((product) => ({
        countryCode,
        handle: product.handle,
      }))
    )
    .flat()

  return staticParams
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle, countryCode } = await params
  const region = await getRegion(countryCode)

  if (!region) {
    notFound()
  }

  const product = await getProductByHandle(handle, region.id)

  if (!product) {
    notFound()
  }

  // Absolute title: bypasses the root layout's `%s | Cardle Sri Lanka`
  // template, which would otherwise double the branding. The bag type comes
  // from the product's category/material so a duffel is never titled a tote.
  const title = productSeoTitle(product)
  const description = productSeoDescription(product)
  const typeLabel = productTypeLabel(product)

  const canonicalUrl = `${REGION_URL}/products/${product.handle}`
  const ogImage = product.thumbnail || "https://cardle.lk/cardle-premium-cotton-totes-coming-soon.jpg"

  return {
    title: { absolute: title },
    description,
    keywords: [
      product.title!,
      `${typeLabel.toLowerCase()} Sri Lanka`,
      `handmade ${typeLabel.toLowerCase()}`,
      `${primaryCategory(product)?.name?.toLowerCase() || "bags"} Sri Lanka`,
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      type: "website",
      url: canonicalUrl,
      siteName: "Cardle",
      images: [
        {
          url: ogImage,
          width: 800,
          height: 1000,
          alt: `${product.title} – Cardle handmade ${typeLabel.toLowerCase()}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  }
}

export default async function ProductPage({ params }: Props) {
  const { countryCode, handle } = await params
  const region = await getRegion(countryCode)

  if (!region) {
    notFound()
  }

  const pricedProduct = await getProductByHandle(handle, region.id)
  if (!pricedProduct) {
    notFound()
  }

  const category = primaryCategory(pricedProduct)

  return (
    <>
      <ProductJsonLd product={pricedProduct} />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: REGION_URL },
          category
            ? { name: category.name, url: `${REGION_URL}/categories/${category.handle}` }
            : { name: "Shop", url: `${REGION_URL}/store` },
          { name: pricedProduct.title, url: `${REGION_URL}/products/${pricedProduct.handle}` },
        ]}
      />
      <ProductTemplate
        product={pricedProduct}
        region={region}
        countryCode={countryCode}
      />
    </>
  )
}
