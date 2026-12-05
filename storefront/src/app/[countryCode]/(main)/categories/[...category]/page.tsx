import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getCategoryByHandle, listCategories } from "@lib/data/categories"
import { listRegions } from "@lib/data/regions"
import { StoreProductCategory, StoreRegion } from "@medusajs/types"
import CategoryTemplate from "@modules/categories/templates"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import { getProductsList } from "@lib/data/products"
import BreadcrumbJsonLd from "@modules/seo/components/breadcrumb-json-ld"
import { CATEGORY_SEO, REGION_URL, jsonLdScript, productFromPrice } from "@lib/util/seo"

type Props = {
  params: Promise<{ category: string[]; countryCode: string }>
  searchParams: Promise<{
    sortBy?: SortOptions
    page?: string
  }>
}

export async function generateStaticParams() {
  const product_categories = await listCategories()

  if (!product_categories) {
    return []
  }

  const countryCodes = await listRegions().then((regions: StoreRegion[]) =>
    regions?.map((r) => r.countries?.map((c) => c.iso_2)).flat()
  )

  const categoryHandles = product_categories.map(
    (category: any) => category.handle
  )

  const staticParams = countryCodes
    ?.map((countryCode: string | undefined) =>
      categoryHandles.map((handle: any) => ({
        countryCode,
        category: [handle],
      }))
    )
    .flat()

  return staticParams
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params

  try {
    const { product_categories } = await getCategoryByHandle(
      params.category
    )

    const title = product_categories
      .map((category: StoreProductCategory) => category.name)
      .join(" | ")

    const lastCategory = product_categories[product_categories.length - 1]
    const seo = CATEGORY_SEO[lastCategory.handle]
    const pageTitle = seo?.title || `${title} | Cardle`
    const description =
      seo?.description ||
      lastCategory.description ||
      `Shop Cardle's ${title} – handmade bags made to order in Sri Lanka, with island-wide delivery.`

    // Sort/page variants (?sortBy=…) all point back at the clean URL.
    const canonicalUrl = `https://cardle.lk/lk/categories/${params.category.join("/")}`

    return {
      title: { absolute: pageTitle },
      description,
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        images: [{ url: "/cardle-cotton-tote-bags-sri-lanka-preview.jpg", alt: "Cardle cotton tote bags" }],
        title: pageTitle,
        description,
        type: "website",
        url: canonicalUrl,
        siteName: "Cardle",
      },
      twitter: {
        card: "summary_large_image",
        title: pageTitle,
        description,
      },
    }
  } catch (error) {
    notFound()
  }
}

export default async function CategoryPage(props: Props) {
  const params = await props.params
  const searchParams = await props.searchParams

  const { sortBy, page } = searchParams

  const { product_categories } = await getCategoryByHandle(
    params.category
  )

  if (!product_categories) {
    notFound()
  }

  const category = product_categories[product_categories.length - 1]
  const categoryUrl = `${REGION_URL}/categories/${params.category.join("/")}`
  // First page of products for the ItemList schema (same cached request the
  // grid makes, so this costs no extra backend call in practice).
  const listed = await getProductsList({
    countryCode: params.countryCode,
    queryParams: { category_id: [category.id], limit: 24 } as any,
  })
    .then(({ response }) => response.products)
    .catch(() => [])

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${categoryUrl}#page`,
    name: CATEGORY_SEO[category.handle]?.title.split(" | ")[0] || category.name,
    url: categoryUrl,
    isPartOf: { "@id": "https://cardle.lk/#website" },
    about: { "@type": "Thing", name: category.name },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: listed.length,
      itemListElement: listed.map((p, i) => {
        const price = productFromPrice(p)
        return {
          "@type": "ListItem",
          position: i + 1,
          url: `${REGION_URL}/products/${p.handle}`,
          name: price ? `${p.title} (${price})` : p.title,
        }
      }),
    },
  }

  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(collectionSchema)} />
    <BreadcrumbJsonLd
      items={[
        { name: "Home", url: REGION_URL },
        ...product_categories.map((c: StoreProductCategory, i: number) => ({
          name: c.name,
          url: `${REGION_URL}/categories/${params.category.slice(0, i + 1).join("/")}`,
        })),
      ]}
    />
    <CategoryTemplate
      categories={product_categories}
      sortBy={sortBy}
      page={page}
      countryCode={params.countryCode}
    />
    </>
  )
}
