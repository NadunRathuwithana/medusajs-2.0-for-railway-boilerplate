import Image from "next/image"
import { HttpTypes } from "@medusajs/types"
import { getProductsList } from "@lib/data/products"
import { productFromPrice, productTypeLabel } from "@lib/util/seo"
import { getCheapestVariant, getPricesForVariant } from "@lib/util/get-product-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

// Live catalog data for blog posts: prices, sizes and photos come straight
// from the store API (cached like every other product request), so a post
// never shows a price or size that has since changed in admin.

export async function getCatalog(countryCode: string): Promise<HttpTypes.StoreProduct[]> {
  try {
    const { response } = await getProductsList({
      countryCode,
      queryParams: {
        limit: 100,
        fields: "*variants.calculated_price,+variants.inventory_quantity,*categories,*images",
      } as any,
    })
    return response.products
  } catch {
    return []
  }
}

const size = (p: HttpTypes.StoreProduct) =>
  p.width && p.height ? `${p.width} × ${p.height}${p.length ? ` × ${p.length}` : ""} in` : "–"

const priceNum = (p: HttpTypes.StoreProduct) =>
  getPricesForVariant(getCheapestVariant(p))?.calculated_price_number ?? Infinity

/** Filter by what the bag is ("Tote Bag", "Duffel Bag", "Crossbody Bag"). */
export const byType = (noun: string) => (p: HttpTypes.StoreProduct) =>
  productTypeLabel(p).endsWith(noun)

async function pick(countryCode: string, filter?: (p: HttpTypes.StoreProduct) => boolean) {
  return (await getCatalog(countryCode))
    .filter(filter || (() => true))
    .sort((a, b) => priceNum(a) - priceNum(b))
}

export default async function BagTable({
  countryCode,
  filter,
  caption,
}: {
  countryCode: string
  filter?: (p: HttpTypes.StoreProduct) => boolean
  caption: string
}) {
  const products = await pick(countryCode, filter)
  if (!products.length) return null

  return (
    <figure className="-mx-6 sm:mx-0 my-2">
      <div className="overflow-x-auto sm:rounded-3xl sm:border sm:border-gray-200">
        <table className="w-full min-w-[560px] text-left text-[15px]">
          <thead>
            <tr className="bg-[#F5F3EF] text-[11px] uppercase tracking-[0.15em] text-gray-600">
              <th scope="col" className="py-3.5 pl-6 pr-4 font-bold">Bag</th>
              <th scope="col" className="py-3.5 pr-4 font-bold">Type</th>
              <th scope="col" className="py-3.5 pr-4 font-bold">Size (W × H × D)</th>
              <th scope="col" className="py-3.5 pr-6 font-bold text-right">From</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {products.map((p) => (
              <tr key={p.id} className="group">
                <td className="py-3 pl-6 pr-4">
                  <LocalizedClientLink href={`/products/${p.handle}`} className="flex items-center gap-3">
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                      {p.thumbnail && (
                        <Image src={p.thumbnail} alt="" fill sizes="48px" className="object-cover" />
                      )}
                    </span>
                    <span className="font-semibold text-[#111111] group-hover:underline underline-offset-4">
                      {p.title}
                    </span>
                  </LocalizedClientLink>
                </td>
                <td className="py-3 pr-4 text-gray-600">{productTypeLabel(p)}</td>
                <td className="py-3 pr-4 text-gray-600 whitespace-nowrap">{size(p)}</td>
                <td className="py-3 pr-6 text-right font-semibold text-[#111111] whitespace-nowrap">
                  {productFromPrice(p) || "–"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="mt-3 px-6 sm:px-0 text-sm text-gray-500">{caption}</figcaption>
    </figure>
  )
}

/** "Shop the guide": a row of product cards, styled like the store grid. */
export async function ShopStrip({
  countryCode,
  filter,
  title,
  href,
  cta,
}: {
  countryCode: string
  filter?: (p: HttpTypes.StoreProduct) => boolean
  title: string
  href: string
  cta: string
}) {
  const products = (await pick(countryCode, filter)).slice(0, 4)
  if (!products.length) return null

  return (
    <section className="py-16 md:py-24 border-t border-gray-200">
      <div className="content-container">
        <div className="flex items-end justify-between gap-6 mb-8 md:mb-10">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-3">Shop the guide</p>
            <h2 className="text-3xl md:text-5xl font-bold uppercase tracking-tighter leading-none text-[#111111]">
              {title}
            </h2>
          </div>
          <LocalizedClientLink href={href} className="contrast-btn hidden sm:inline-flex text-sm font-semibold whitespace-nowrap">
            {cta}
          </LocalizedClientLink>
        </div>
        <ul className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-8 md:gap-6">
          {products.map((p) => (
            <li key={p.id}>
              <LocalizedClientLink href={`/products/${p.handle}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-gray-100">
                  {p.thumbnail && (
                    <Image
                      src={p.thumbnail}
                      alt={`${p.title} – Cardle ${productTypeLabel(p).toLowerCase()}`}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-[1500ms] ease-[cubic-bezier(0.25,1,0.5,1)]"
                    />
                  )}
                </div>
                <div className="mt-3 flex flex-col gap-0.5">
                  <span className="text-[15px] font-semibold text-[#111111]">{p.title}</span>
                  <span className="text-sm text-gray-500">
                    {productTypeLabel(p)} · from {productFromPrice(p)}
                  </span>
                </div>
              </LocalizedClientLink>
            </li>
          ))}
        </ul>
        <LocalizedClientLink href={href} className="contrast-btn sm:hidden mt-8 inline-flex text-sm font-semibold">
          {cta}
        </LocalizedClientLink>
      </div>
    </section>
  )
}

/** Cover photo URL for a post: a chosen shot from a product's gallery. */
export async function getCoverUrl(
  countryCode: string,
  cover: { handle: string; image: number }
): Promise<string | null> {
  const p = (await getCatalog(countryCode)).find((x) => x.handle === cover.handle)
  if (!p) return null
  return p.images?.[cover.image]?.url || p.thumbnail || null
}
