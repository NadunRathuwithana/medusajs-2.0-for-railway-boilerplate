import { sdk } from "@lib/config"
import { HttpTypes } from "@medusajs/types"
import { cache } from "react"
import { getRegion } from "./regions"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import { sortProducts } from "@lib/util/sort-products"
import { slimProduct, slimProducts } from "@lib/util/slim-product"
import { withRetry, nextFetchOptions } from "@lib/util/with-retry"

// Ranked most-sold-first, backed by real order data (see
// backend/src/api/store/products/best-selling/route.ts) — "Best selling"
// previously had no sales data behind it at all and silently fell back to
// sorting by created_at, which just looked like a random order relative to
// actual sales. Revalidates hourly: real sales volume doesn't need to be
// live-accurate to the second, and this avoids re-running the aggregation
// query on every store-page view.
export const getBestSellingProductIds = cache(async function (): Promise<string[]> {
  try {
    return await withRetry(async () => {
      const { product_ids } = await sdk.client.fetch<{ product_ids: string[] }>(
        "/store/products/best-selling",
        nextFetchOptions(["best-selling"], 3600)
      )
      return product_ids ?? []
    })
  } catch (e) {
    // Best-selling ranking is a nice-to-have ordering, not critical data —
    // fall back to no ranking (callers treat an empty list as "unranked")
    // rather than breaking the store page if this fails.
    return []
  }
})

// See lib/data/regions.ts for why `revalidate` (not just `tags`) matters on
// Next 15 — without it these product reads were live, uncached backend
// round-trips on every single page load.
// 60s keeps stock and price close to live without hitting the backend on every view.
const PRODUCTS_REVALIDATE_SECONDS = 60

export const getProductsById = cache(async function ({
  ids,
  regionId,
}: {
  ids: string[]
  regionId: string
}) {
  return withRetry(() =>
    sdk.store.product
      .list(
        {
          id: ids,
          region_id: regionId,
          fields: "*variants.calculated_price,+variants.inventory_quantity,*variants.images",
        },
        nextFetchOptions(["products"], PRODUCTS_REVALIDATE_SECONDS)
      )
      .then(({ products }) => {
        return slimProducts(products)
      })
  )
})

export const getProductByHandle = cache(async function (
  handle: string,
  regionId: string
) {
  return withRetry(() =>
    sdk.store.product
      .list(
        {
          handle,
          region_id: regionId,
          fields:
            "*variants.calculated_price,+variants.inventory_quantity,+variants.weight,+variants.length,+variants.height,+variants.width,+variants.metadata,*variants.images,+metadata,*categories",
        },
        nextFetchOptions(["products"], PRODUCTS_REVALIDATE_SECONDS)
      )
      .then(({ products }) => {
        const p: any = products[0]
        // Internal products (e.g. the packing line) are not shoppable pages.
        if (p?.metadata?.internal || p?.handle === "internal-packing") return undefined
        return p ? slimProduct(p) : p
      })
  )
})

export const getProductsList = cache(async function ({
  pageParam = 1,
  queryParams,
  countryCode,
}: {
  pageParam?: number
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
  countryCode: string
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
}> {
  const limit = queryParams?.limit || 12
  const validPageParam = Math.max(pageParam, 1);
  const offset = (validPageParam - 1) * limit
  const region = await getRegion(countryCode)

  if (!region) {
    return {
      response: { products: [], count: 0 },
      nextPage: null,
    }
  }
  return withRetry(() =>
    sdk.store.product
      .list(
        {
          limit,
          offset,
          region_id: region.id,
          fields: "*variants.calculated_price,+variants.inventory_quantity,*variants.images",
          ...queryParams,
        },
        nextFetchOptions(["products"], PRODUCTS_REVALIDATE_SECONDS)
      )
      .then(({ products: all, count }) => {
        // The hidden "Packing" product (used to charge packing upgrades) is never listed.
        const products = slimProducts(all.filter((p) => !(p.metadata as any)?.internal))
        const nextPage = count > offset + limit ? pageParam + 1 : null

        return {
          response: {
            products,
            count,
          },
          nextPage: nextPage,
          queryParams,
        }
      })
  )
})

/**
 * This will fetch 100 products to the Next.js cache and sort them based on the sortBy parameter.
 * It will then return the paginated products based on the page and limit parameters.
 */
export const getProductsListWithSort = cache(async function ({
  page = 0,
  queryParams,
  sortBy = "created_at",
  countryCode,
}: {
  page?: number
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
  sortBy?: SortOptions
  countryCode: string
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
}> {
  const limit = queryParams?.limit || 12

  const {
    response: { products, count },
  } = await getProductsList({
    pageParam: 0,
    queryParams: {
      ...queryParams,
      limit: 100,
    },
    countryCode,
  })

  let sortedProducts: HttpTypes.StoreProduct[]
  if (sortBy === "best_selling") {
    const rankedIds = await getBestSellingProductIds()
    const rank = new Map(rankedIds.map((id, index) => [id, index]))
    // Products with no sales yet aren't in the ranking — keep them, ordered
    // newest-first, after everything that has actually sold at least once.
    sortedProducts = [...products].sort((a, b) => {
      const rankA = rank.get(a.id!) ?? Infinity
      const rankB = rank.get(b.id!) ?? Infinity
      if (rankA !== rankB) return rankA - rankB
      return new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime()
    })
  } else {
    sortedProducts = sortProducts(products, sortBy)
  }

  const pageParam = (Math.max(1, Number(page) || 1) - 1) * limit

  const nextPage = count > pageParam + limit ? pageParam + limit : null

  const paginatedProducts = sortedProducts.slice(pageParam, pageParam + limit)

  return {
    response: {
      products: paginatedProducts,
      count,
    },
    nextPage,
    queryParams,
  }
})
