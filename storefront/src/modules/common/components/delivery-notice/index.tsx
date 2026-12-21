"use client"

// One delivery line shown on the product page, the cart and the checkout
// shipping step, so the Rs 500 fee and the Christmas cutoff are never a
// surprise at payment. Everything date-related comes from env vars, so no
// date shows until one is set:
//   NEXT_PUBLIC_XMAS_CUTOFF        last order date for Christmas delivery, YYYY-MM-DD
//   NEXT_PUBLIC_DELIVERY_COLOMBO   e.g. "1-3 working days"
//   NEXT_PUBLIC_DELIVERY_OUTSTATION e.g. "3-7 working days"
// The cutoff line hides itself after the cutoff date (Asia/Colombo).

const FEE = "Rs 500"
const CUTOFF = process.env.NEXT_PUBLIC_XMAS_CUTOFF
const COLOMBO = process.env.NEXT_PUBLIC_DELIVERY_COLOMBO
const OUTSTATION = process.env.NEXT_PUBLIC_DELIVERY_OUTSTATION

const colomboToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date())

const cutoffLabel = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
}

export const deliveryTimeText = () =>
  COLOMBO && OUTSTATION
    ? `Colombo ${COLOMBO}, outstation ${OUTSTATION}`
    : "Approx. 3-10 working days"

export default function DeliveryNotice({ className = "" }: { className?: string }) {
  const showCutoff = !!CUTOFF && /^\d{4}-\d{2}-\d{2}$/.test(CUTOFF) && colomboToday() <= CUTOFF
  return (
    <div className={`rounded-xl bg-gray-50 px-4 py-3 text-[13px] text-gray-700 ${className}`} data-testid="delivery-notice">
      <p>
        <span className="font-semibold">Delivery {FEE} island-wide.</span>{" "}
        {deliveryTimeText()}. Cash on delivery for orders up to Rs 8,000.
      </p>
      {showCutoff && (
        <p className="mt-1 font-semibold text-gray-900">
          Order by {cutoffLabel(CUTOFF!)} for delivery before Christmas.
        </p>
      )}
    </div>
  )
}
