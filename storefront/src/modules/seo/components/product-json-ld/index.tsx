import { HttpTypes } from "@medusajs/types"
import {
  getCheapestVariant,
  getPricesForVariant,
  isVariantInStock,
} from "@lib/util/get-product-price"
import { ORG_ID, primaryCategory, productTypeLabel } from "@lib/util/seo"

type ProductJsonLdProps = {
  product: HttpTypes.StoreProduct
}

export default function ProductJsonLd({ product }: ProductJsonLdProps) {
  // Must match the real, canonical (sitemap-listed) URL — the bare
  // /products/... path 30x-redirects to /lk/products/..., which structured
  // data validators and crawlers treat as a weaker signal than a direct
  // match. Hardcoded "/lk" matches this single-region site's existing
  // convention (see BreadcrumbJsonLd's usage on the same page).
  const productUrl = `https://cardle.lk/lk/products/${product.handle}`
  const images = product.images?.map((img) => img.url) || []
  if (product.thumbnail && !images.includes(product.thumbnail)) {
    images.unshift(product.thumbnail)
  }

  // Priced/valued off the same variant the storefront shows as "the" price
  // for this product (cheapest sellable variant) — keeps this in lockstep
  // with what ProductPrice/ProductActions actually render.
  const cheapestVariant = getCheapestVariant(product)
  const priceInfo = getPricesForVariant(cheapestVariant)
  const sku = cheapestVariant?.sku || product.variants?.[0]?.sku || product.id

  const typeLabel = productTypeLabel(product)
  const category = primaryCategory(product)
  // Dimensions are stored in inches and weight in grams (see ProductTabs).
  const dim = (v: number | null | undefined) =>
    v ? { "@type": "QuantitativeValue", value: v, unitCode: "INH" } : undefined

  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: product.title,
    description:
      product.description ||
      `${product.title} – handmade ${typeLabel.toLowerCase()} by Cardle, made to order in Sri Lanka.`,
    url: productUrl,
    image: images,
    brand: {
      "@type": "Brand",
      name: "Cardle",
    },
    manufacturer: { "@id": ORG_ID },
    category: category?.name || typeLabel,
    ...(product.material ? { material: product.material.trim() } : {}),
    countryOfOrigin: { "@type": "Country", name: "Sri Lanka" },
    ...(product.weight
      ? { weight: { "@type": "QuantitativeValue", value: product.weight, unitCode: "GRM" } }
      : {}),
    ...(dim(product.width) ? { width: dim(product.width) } : {}),
    ...(dim(product.height) ? { height: dim(product.height) } : {}),
    ...(dim(product.length) ? { depth: dim(product.length) } : {}),
    sku,
    mpn: sku,
    ...(priceInfo
      ? {
          offers: {
            "@type": "Offer",
            url: productUrl,
            priceCurrency: priceInfo.currency_code.toUpperCase(),
            price: priceInfo.calculated_price_number.toFixed(2),
            priceValidUntil: new Date(
              new Date().setFullYear(new Date().getFullYear() + 1)
            )
              .toISOString()
              .split("T")[0],
            availability: isVariantInStock(cheapestVariant)
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@id": ORG_ID },
            // Mirrors /shipping (LKR 500 island-wide, 3-10 working days) and
            // /returns (7-day returns). Update these if either page changes.
            shippingDetails: {
              "@type": "OfferShippingDetails",
              shippingRate: {
                "@type": "MonetaryAmount",
                value: "500",
                currency: "LKR",
              },
              shippingDestination: {
                "@type": "DefinedRegion",
                addressCountry: "LK",
              },
              deliveryTime: {
                "@type": "ShippingDeliveryTime",
                handlingTime: {
                  "@type": "QuantitativeValue",
                  minValue: 0,
                  maxValue: 2, // handling 0-2 + transit 3-8 = 3-10 working days (policy)
                  unitCode: "DAY",
                },
                transitTime: {
                  "@type": "QuantitativeValue",
                  minValue: 3,
                  maxValue: 8,
                  unitCode: "DAY",
                },
              },
            },
            hasMerchantReturnPolicy: {
              "@type": "MerchantReturnPolicy",
              applicableCountry: "LK",
              returnPolicyCategory:
                "https://schema.org/MerchantReturnFiniteReturnWindow",
              merchantReturnDays: 7,
              returnMethod: "https://schema.org/ReturnByMail",
              url: "https://cardle.lk/lk/returns",
            },
          },
        }
      : {}),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
    />
  )
}
