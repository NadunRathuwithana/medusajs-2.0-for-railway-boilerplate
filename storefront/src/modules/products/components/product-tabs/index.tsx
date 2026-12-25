"use client"

import Accordion from "./accordion"
import { HttpTypes } from "@medusajs/types"
import { CalendarDays, Truck } from "lucide-react"
import { useEffect, useMemo, useState } from "react"

type ProductTabsProps = {
  product: HttpTypes.StoreProduct
}

// `metadata` is an untyped bag on the base product type — these are the two
// custom keys the admin's "Extra Product Details" widget writes.
type ProductCustomMetadata = {
  strap_length?: number | string | null
  size_chart_url?: string | null
}

const ProductTabs = ({ product }: ProductTabsProps) => {
  const metadata = (product.metadata ?? {}) as ProductCustomMetadata

  const tabs = [
    {
      label: "Description & Fit",
      component: <DescriptionTab product={product} />,
    },
    {
      label: "Shipping",
      component: <ShippingInfoTab product={product} />,
    },
  ]

  if (product.tags && product.tags.length > 0) {
    tabs.push({
      label: "Tags",
      component: <TagsTab product={product} />,
    })
  }

  if (metadata.size_chart_url) {
    tabs.push({
      label: "Size Guide",
      component: <SizeGuideTab product={product} />,
    })
  }

  return (
    <div className="w-full mt-4">
      <Accordion type="multiple" defaultValue={["Description & Fit"]}>
        {tabs.map((tab, i) => (
          <Accordion.Item
            key={i}
            title={tab.label}
            headingSize="medium"
            value={tab.label}
          >
            {tab.component}
          </Accordion.Item>
        ))}
      </Accordion>
    </div>
  )
}

// Medusa stores width/height/length in inches here — shown as-is, with the
// cm equivalent kept alongside in brackets as a reference conversion.
const inchesToCm = (inches: number) => (inches * 2.54).toFixed(1)

type VariantDimensions = {
  weight?: number | null
  length?: number | null
  height?: number | null
  width?: number | null
}

const DescriptionTab = ({ product }: ProductTabsProps) => {
  const metadata = (product.metadata ?? {}) as ProductCustomMetadata
  // strap_length is inches (number) or a word such as "Adjustable".
  const strapRaw = metadata.strap_length
  const strapInches =
    strapRaw != null && String(strapRaw).trim() !== "" && !Number.isNaN(Number(strapRaw))
      ? Number(strapRaw)
      : null
  const strapText =
    strapInches === null && typeof strapRaw === "string" && strapRaw.trim() ? strapRaw.trim() : null
  const hasStrapLength = strapInches !== null || strapText !== null

  // Static (product-level) values are the default/fallback. Once a variant
  // is selected, its own weight/dimensions take over per-field — a variant
  // that doesn't override a given field still falls back to the product's.
  const [variantDimensions, setVariantDimensions] = useState<VariantDimensions | null>(null)

  useEffect(() => {
    const handleVariantDimensionsChange = (e: CustomEvent<VariantDimensions | null>) => {
      setVariantDimensions(e.detail)
    }
    window.addEventListener(
      "variantDimensionsChange",
      handleVariantDimensionsChange as EventListener
    )
    return () =>
      window.removeEventListener(
        "variantDimensionsChange",
        handleVariantDimensionsChange as EventListener
      )
  }, [])

  const width = variantDimensions?.width ?? product.width
  const height = variantDimensions?.height ?? product.height
  const length = variantDimensions?.length ?? product.length
  const weight = variantDimensions?.weight ?? product.weight

  return (
    <div className="py-6">
      <div className="text-sm text-gray-500 whitespace-pre-line leading-relaxed mb-6">
        {product.description || "No description available for this product."}
      </div>

      {(width || height || length || weight || hasStrapLength) && (
        <div className="border-t border-gray-100 pt-6">
          <h3 className="text-sm font-semibold mb-4 text-gray-900">Product Dimensions</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-4 gap-x-4 text-sm">
            {width && (
              <div className="flex flex-col">
                <span className="text-gray-500 font-medium text-xs">Width</span>
                <span className="font-medium text-gray-900 mt-0.5">
                  {width} in{" "}
                  <span className="text-gray-500 font-normal">(≈ {inchesToCm(width)} cm)</span>
                </span>
              </div>
            )}
            {height && (
              <div className="flex flex-col">
                <span className="text-gray-500 font-medium text-xs">Height</span>
                <span className="font-medium text-gray-900 mt-0.5">
                  {height} in{" "}
                  <span className="text-gray-500 font-normal">(≈ {inchesToCm(height)} cm)</span>
                </span>
              </div>
            )}
            {length && (
              <div className="flex flex-col">
                <span className="text-gray-500 font-medium text-xs">Depth</span>
                <span className="font-medium text-gray-900 mt-0.5">
                  {length} in{" "}
                  <span className="text-gray-500 font-normal">(≈ {inchesToCm(length)} cm)</span>
                </span>
              </div>
            )}
            {hasStrapLength && (
              <div className="flex flex-col">
                <span className="text-gray-500 font-medium text-xs">Strap Length</span>
                <span className="font-medium text-gray-900 mt-0.5">
                  {strapInches !== null ? (
                    <>
                      {strapInches} in{" "}
                      <span className="text-gray-500 font-normal">
                        (≈ {inchesToCm(strapInches)} cm)
                      </span>
                    </>
                  ) : (
                    strapText
                  )}
                </span>
              </div>
            )}
            {weight && (
              <div className="flex flex-col">
                <span className="text-gray-500 font-medium text-xs">Weight</span>
                <span className="font-medium text-gray-900 mt-0.5">{weight} g</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

const ShippingInfoTab = ({ product }: ProductTabsProps) => {

  const { minDate, maxDate } = useMemo(() => {
    const today = new Date()
    const addWorkingDays = (date: Date, days: number) => {
      const result = new Date(date)
      let addedDays = 0
      while (addedDays < days) {
        result.setDate(result.getDate() + 1)
        if (result.getDay() !== 0 && result.getDay() !== 6) {
          addedDays++
        }
      }
      return result
    }
    return {
      minDate: addWorkingDays(today, 3),
      maxDate: addWorkingDays(today, 10),
    }
  }, [])

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
  const minDay = minDate.getDate()
  const maxDay = maxDate.getDate()
  const minMonth = monthNames[minDate.getMonth()]
  const maxMonth = monthNames[maxDate.getMonth()]
  const maxYear = maxDate.getFullYear()

  const estimatedArrival = minDate.getMonth() === maxDate.getMonth()
    ? `${minDay} - ${maxDay} ${minMonth} ${maxYear}`
    : `${minDay} ${minMonth} - ${maxDay} ${maxMonth} ${maxYear}`

  return (
    <div className="py-6">
      <div className="grid grid-cols-2 gap-y-8 gap-x-4">

        {/* Delivery Time */}
        <div className="flex items-start gap-x-4">
          <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center flex-shrink-0">
            <CalendarDays className="w-5 h-5 text-bold" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-400 font-medium">Delivery Time</span>
            <span className="text-sm font-semibold text-bold mt-0.5">3-10 Working Days</span>
          </div>
        </div>

        {/* Estimation Arrive */}
        <div className="flex items-start gap-x-4">
          <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center flex-shrink-0">
            <Truck className="w-5 h-5 text-bold" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-400 font-medium">Estimation Arrive</span>
            <span className="text-sm font-semibold text-bold mt-0.5">{estimatedArrival}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

const SizeGuideTab = ({ product }: ProductTabsProps) => {
  const metadata = (product.metadata ?? {}) as ProductCustomMetadata
  if (!metadata.size_chart_url) return null

  return (
    <div className="py-6">
      {/* Plain <img>, not next/image — the uploaded chart's dimensions are
          unknown, same reasoning as the product-card mini carousel. */}
      <img
        src={metadata.size_chart_url}
        alt={`${product.title} size guide`}
        className="max-w-full h-auto rounded-xl"
      />
    </div>
  )
}

const TagsTab = ({ product }: ProductTabsProps) => {
  return (
    <div className="py-6">
      <div className="flex flex-wrap gap-2">
        {product.tags?.map((tag) => (
          <span
            key={tag.id}
            className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm font-medium capitalize tracking-wide"
          >
            {tag.value}
          </span>
        ))}
      </div>
    </div>
  )
}

export default ProductTabs
