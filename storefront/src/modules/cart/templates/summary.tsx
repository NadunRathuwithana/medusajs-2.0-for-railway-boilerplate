"use client"

import { Button, Heading } from "@medusajs/ui"

import CartTotals from "@modules/common/components/cart-totals"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"
import { Lock } from "lucide-react"
import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import FreeThirdDialog from "../components/free-third/dialog"
import DeliveryNotice from "@modules/common/components/delivery-notice"
import type { FreeOption } from "../components/free-third/options"

type SummaryProps = {
  cart: HttpTypes.StoreCart & {
    promotions: HttpTypes.StorePromotion[]
  }
  freeOptions?: FreeOption[]
}

const Summary = ({ cart, freeOptions = [] }: SummaryProps) => {
  const router = useRouter()
  const { countryCode } = useParams() as { countryCode: string }
  const [offerOpen, setOfferOpen] = useState(false)
  // Ask once per cart: after "No thanks" the next Check out goes straight through.
  const skipKey = `free-third-skipped:${cart.id}:${(cart.items ?? []).length}`
  const wasSkipped = () => { try { return sessionStorage.getItem(skipKey) === "1" } catch { return false } }
  const goCheckout = () => router.push(`/${countryCode}/checkout`)
  const blocked = (cart.items ?? []).some((i: any) => !!i?.stock_issue)
  return (
    <div className="flex flex-col gap-y-4 sm:gap-y-6">
      <h2 className="text-[20px] sm:text-[24px] font-bold text-bold tracking-tight">
        Order Summary
      </h2>
      
      <div className="cart-totals-wrapper">
        <CartTotals totals={cart} />
      </div>

      <DeliveryNotice />
      
      {blocked && (
        <p className="text-[13px] text-red-600">
          Some items in your cart are sold out or low on stock. Please update them before checking out.
        </p>
      )}
      {blocked ? (
        <button disabled className="w-full mt-4 h-[60px] bg-gray-300 text-white rounded-[16px] flex items-center justify-center gap-2 font-medium text-[16px] cursor-not-allowed">
          <Lock className="w-4 h-4" />
          Check out
        </button>
      ) : (
      <>
      <FreeThirdDialog
        open={offerOpen}
        options={freeOptions}
        countryCode={countryCode}
        onClose={() => setOfferOpen(false)}
        onSkip={() => { try { sessionStorage.setItem(skipKey, "1") } catch {} ; setOfferOpen(false); goCheckout() }}
      />
      <LocalizedClientLink
        href="/checkout"
        data-testid="checkout-button"
        className="w-full mt-4"
        onClick={(e: any) => {
          if (freeOptions.length && !wasSkipped()) {
            e.preventDefault()
            setOfferOpen(true)
          }
        }}
      >
        <button className="w-full h-[60px] bg-[#111111] hover:bg-black text-white rounded-[16px] flex items-center justify-center gap-2 font-medium text-[16px] transition-colors shadow-lg">
          <Lock className="w-4 h-4" />
          Check out
        </button>
      </LocalizedClientLink>
      </>
      )}
    </div>
  )
}

export default Summary
