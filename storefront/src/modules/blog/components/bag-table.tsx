import { HttpTypes } from "@medusajs/types"
import { getProductsList } from "@lib/data/products"
import { productFromPrice, productTypeLabel } from "@lib/util/seo"
import { getCheapestVariant, getPricesForVariant } from "@lib/util/get-product-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

// Live catalog data for blog posts: prices and sizes come straight from the
// store API (cached like every other product request), so a post never shows
// a price or size that has since changed in admin.

export async function getCatalog(countryCode: string): Promise<HttpTypes.StoreProduct[]> {
  try {
    const { response } = await getProductsList({
      countryCode,
      queryParams: {
        limit: 100,
        fields: "*variants.calculated_price,+variants.inventory_quantity,*categories",
      } as any,
    })
    return response.products
  } catch {
    return []
  }
}

const size = (p: HttpTypes.StoreProduct) =>
  p.width && p.height
    ? `${p.width} x ${p.height}${p.length ? ` x ${p.length}` : ""} in`
    : "See product page"

export default async function BagTable({
  countryCode,
  filter,
  caption,
}: {
  countryCode: string
  filter?: (p: HttpTypes.StoreProduct) => boolean
  caption: string
}) {
  const products = (await getCatalog(countryCode)).filter(filter || (() => true))
  if (!products.length) return null

  const rows = products
    .map((p) => ({
      p,
      price: productFromPrice(p),
      n: getPricesForVariant(getCheapestVariant(p))?.calculated_price_number ?? Infinity,
    }))
    .sort((a, b) => a.n - b.n)

  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full text-left text-base border-collapse min-w-[520px]">
        <caption className="text-sm text-gray-500 text-left mb-2">{caption}</caption>
        <thead>
          <tr className="border-b border-gray-200 text-gray-900">
            <th scope="col" className="py-2 pr-4 font-semibold">Bag</th>
            <th scope="col" className="py-2 pr-4 font-semibold">Type</th>
            <th scope="col" className="py-2 pr-4 font-semibold">Size (W x H x D)</th>
            <th scope="col" className="py-2 font-semibold">From</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ p, price }) => (
            <tr key={p.id} className="border-b border-gray-100">
              <td className="py-2 pr-4">
                <LocalizedClientLink href={`/products/${p.handle}`} className="underline underline-offset-4 hover:text-gray-900">
                  {p.title}
                </LocalizedClientLink>
              </td>
              <td className="py-2 pr-4">{productTypeLabel(p)}</td>
              <td className="py-2 pr-4 whitespace-nowrap">{size(p)}</td>
              <td className="py-2 whitespace-nowrap">{price || "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Filter by what the bag is ("Tote Bag", "Duffel Bag", "Crossbody Bag"). */
export const byType = (noun: string) => (p: HttpTypes.StoreProduct) =>
  productTypeLabel(p).endsWith(noun)
