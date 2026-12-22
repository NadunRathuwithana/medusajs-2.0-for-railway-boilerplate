import { Metadata } from "next"
import { redirect } from "next/navigation"

import Wrapper from "@modules/checkout/components/payment-wrapper"
import CheckoutForm from "@modules/checkout/templates/checkout-form"
import { getPacking } from "@lib/data/addons"
import CheckoutSummary from "@modules/checkout/templates/checkout-summary"
import MobileCheckoutSummary from "@modules/checkout/components/mobile-checkout-summary"
import { enrichLineItems, retrieveLiveCart } from "@lib/data/cart"
import { HttpTypes } from "@medusajs/types"
import { getCustomer } from "@lib/data/customer"
import BackButton from "@modules/common/components/back-button"

export const metadata: Metadata = {
  title: "Checkout",
}

const fetchCart = async (countryCode: string) => {
  const cart = await retrieveLiveCart()
  if (!cart) {
    // No cart, or it already became an order: show the (empty) cart page
    // rather than a 404.
    redirect(`/${countryCode}/cart`)
  }

  if (cart?.items?.length) {
    // A products-endpoint blip must not turn checkout into "Something went
    // wrong" (the nav cart already falls back the same way): keep the plain
    // cart lines, they still have title, thumbnail, quantity and price.
    try {
      const enrichedItems = await enrichLineItems(cart?.items, cart?.region_id!)
      cart.items = enrichedItems as HttpTypes.StoreCartLineItem[]
    } catch {}
  }

  return cart
}

import CheckoutTracker from "@components/analytics/CheckoutTracker"

export default async function Checkout(props: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await props.params
  const cart = await fetchCart(countryCode)
  const customer = await getCustomer()
  const packing = await getPacking()

  return (
    <div className="bg-[#fafafa] min-h-screen py-4 sm:py-12 md:py-24">
      <CheckoutTracker cart={cart} />
      <div className="content-container !px-4 sm:!px-6 max-w-[1140px] mx-auto">
        <div className="mb-4 sm:mb-6">
          <BackButton />
        </div>
        <MobileCheckoutSummary cart={cart} packing={packing} />

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-12">
          <div className="flex-1 bg-white p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl shadow-sm border border-gray-100">
            <Wrapper cart={cart}>
              <CheckoutForm cart={cart} customer={customer} />
            </Wrapper>
          </div>
          <div className="hidden lg:block w-full lg:w-[400px] flex-shrink-0">
            <div className="sticky top-24 bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
              <CheckoutSummary cart={cart} packing={packing} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
