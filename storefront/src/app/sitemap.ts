import { MetadataRoute } from "next"
import { sdk } from "@lib/config"
import { POSTS } from "@modules/blog/posts"

const BASE_URL = "https://cardle.lk"
// Cardle only ever serves the "lk" region — "/" itself just 307-redirects to
// /lk and is never a URL Google should index or crawl-consolidate onto, so
// every sitemap entry points straight at the region-prefixed URL that
// actually returns 200.
const REGION_URL = `${BASE_URL}/lk`

async function getAllProducts(): Promise<{ handle: string; updated_at?: string | null; thumbnail?: string | null; images?: { url: string }[] | null }[]> {
  try {
    const { products } = await sdk.store.product.list(
      { limit: 500, fields: "handle,updated_at,metadata,thumbnail,*images" },
      { next: { revalidate: 3600, tags: ["products"] } } as any
    )
    return (products || []).filter((p: any) => !p?.metadata?.internal && p?.handle !== "internal-packing")
  } catch {
    return []
  }
}

async function getAllCollections(): Promise<{ handle: string; updated_at?: string | null }[]> {
  try {
    const { collections } = await sdk.store.collection.list(
      { limit: 100 },
      { next: { revalidate: 3600, tags: ["collections"] } } as any
    )
    return collections || []
  } catch {
    return []
  }
}

async function getAllCategories(): Promise<{ handle: string; updated_at?: string | null; parent?: string | null }[]> {
  try {
    const { product_categories } = await sdk.store.category.list(
      { limit: 200, fields: "handle,updated_at,parent_category.handle" } as any,
      { next: { revalidate: 3600, tags: ["categories"] } } as any
    )
    return (product_categories || []).map((c: any) => ({ handle: c.handle, updated_at: c.updated_at, parent: c.parent_category?.handle ?? null }))
  } catch {
    return []
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, collections, categories] = await Promise.all([
    getAllProducts(),
    getAllCollections(),
    getAllCategories(),
  ])

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: REGION_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${REGION_URL}/store`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${REGION_URL}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${REGION_URL}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${REGION_URL}/faq`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${REGION_URL}/shipping`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${REGION_URL}/returns`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    // privacy and terms are noindex, so they stay out of the sitemap
    // (listing a noindex URL is reported as a conflict in Search Console).
    ...["refunds"].map((p) => ({
      url: `${REGION_URL}/${p}`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
  ]

  const blogPages: MetadataRoute.Sitemap = [
    { url: `${REGION_URL}/blog`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.6 },
    ...POSTS.map((p) => ({
      url: `${REGION_URL}/blog/${p.slug}`,
      lastModified: new Date(p.updated),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ]

  const collectionPages: MetadataRoute.Sitemap = collections
    .filter((c) => !!c.handle && c.handle !== "uncategorized")
    .map((collection) => ({
      url: `${REGION_URL}/collections/${collection.handle}`,
      lastModified: collection.updated_at ? new Date(collection.updated_at) : new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }))

  const productPages: MetadataRoute.Sitemap = products
    .filter((p) => !!p.handle)
    .map((product) => ({
      url: `${REGION_URL}/products/${product.handle}`,
      lastModified: product.updated_at ? new Date(product.updated_at) : new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      // Image sitemap entries help product photos show in Google Images.
      images: Array.from(
        new Set([product.thumbnail, ...(product.images || []).map((i) => i.url)].filter(Boolean) as string[])
      )
        .slice(0, 10)
        .map((u) => encodeURI(decodeURI(u))),
    }))

  const categoryPages: MetadataRoute.Sitemap = categories
    .filter((c) => !!c.handle)
    .map((c) => ({
      url: `${REGION_URL}/categories/${c.parent ? `${c.parent}/` : ""}${c.handle}`,
      lastModified: c.updated_at ? new Date(c.updated_at) : new Date(),
      changeFrequency: "weekly" as const,
      // Category pages are the main landing pages for "tote bags sri lanka" etc.
      priority: 0.9,
    }))

  return [...staticPages, ...categoryPages, ...collectionPages, ...productPages, ...blogPages]
}
