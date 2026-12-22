import ItemsPreviewTemplate from "@modules/cart/templates/preview"
import DiscountCode from "@modules/checkout/components/discount-code"
import { LiveTotals } from "@modules/checkout/components/packing/live-totals"
import { convertToLocale } from "@lib/util/money"
import Packing from "@modules/checkout/components/packing"
import type { Packing as PackingData } from "@lib/data/addons"

const CheckoutSummary = ({ cart, packing, promoOpen }: { cart: any; packing?: PackingData; promoOpen?: boolean }) => {
  // Packing extras are shown in their own block, not as products.
  const products = (cart?.items ?? []).filter((i: any) => !i?.metadata?.packing)
  const itemCount = products.reduce(
    (acc: number, item: any) => acc + item.quantity,
    0
  ) ?? 0

  return (
    <div className="sticky top-6 flex flex-col">
      {/* Header */}
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="text-[20px] font-bold text-gray-900 tracking-tight">
          Order summary
        </h2>
        <span className="text-[13px] text-gray-400 font-medium">
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
      </div>

      {/* Items list */}
      <div className="mb-4">
        <ItemsPreviewTemplate items={products} />
      </div>

      {packing && <Packing cart={cart} packing={packing} />}

      {/* Promo code — sits just above the totals */}
      <div className="border border-dashed border-gray-200 rounded-xl px-4 py-3 mb-4 bg-gray-50/50">
        <DiscountCode cart={cart} defaultOpen={promoOpen} />
      </div>

      {/* Totals block */}
      <div className="bg-gray-50 rounded-2xl px-5 py-4">
        <LiveTotals cart={cart} packing={packing} />
      </div>
    </div>
  )
}

export default CheckoutSummary
