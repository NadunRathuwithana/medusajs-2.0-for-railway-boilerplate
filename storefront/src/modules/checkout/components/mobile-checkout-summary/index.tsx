"use client"

import { useState } from "react"
import CheckoutSummary from "@modules/checkout/templates/checkout-summary"
import { convertToLocale } from "@lib/util/money"
import { usePackingSelection, withPackingDelta } from "@modules/checkout/components/packing/packing-store"
import { ShoppingCart, ChevronDown, ChevronUp } from "lucide-react"

const MobileCheckoutSummary = ({ cart, packing }: { cart: any; packing?: any }) => {
  const [isOpen, setIsOpen] = useState(false)
  // Opened from the promo link: show the code box itself, not one more toggle.
  const [promoOpen, setPromoOpen] = useState(false)

  const { delta } = usePackingSelection(cart, packing)
  const total = convertToLocale({
    amount: withPackingDelta(cart, delta).total ?? 0,
    currency_code: cart.currency_code,
  })

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden mb-6 lg:hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-5 bg-gray-50 hover:bg-gray-100 transition-colors focus:outline-none"
      >
        <div className="flex items-center gap-2 text-gray-800 font-medium text-[13px]">
          <ShoppingCart className="w-4 h-4 text-gray-500" />
          {isOpen ? "Hide order summary" : "Show order summary"}
          <ChevronDown className={`w-3.5 h-3.5 ml-1 text-gray-400 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
        </div>
        <span className="font-bold text-[18px] text-gray-900">{total}</span>
      </button>
      {/* The promo code box lives inside the collapsed summary; on phones
          nobody found it. One tap opens the summary at the code box. */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setPromoOpen(true)
            setIsOpen(true)
          }}
          className="w-full text-left px-5 py-3 text-[13px] text-gray-700 underline underline-offset-2 border-t border-gray-100"
          data-testid="mobile-promo-code-link"
        >
          Have a promo code?
        </button>
      )}

      <div 
        className={`transition-all duration-500 ease-in-out overflow-hidden ${
          isOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="p-5 border-t border-gray-100">
          {/* Mounted only when open: no hidden duplicate controls in the tab order */}
          {isOpen && <CheckoutSummary cart={cart} packing={packing} promoOpen={promoOpen} />}
        </div>
      </div>
    </div>
  )
}

export default MobileCheckoutSummary
