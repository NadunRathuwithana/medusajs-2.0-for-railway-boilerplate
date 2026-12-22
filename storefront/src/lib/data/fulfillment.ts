import { sdk } from "@lib/config"
import { withRetry } from "@lib/util/with-retry"
import { cache } from "react"

// Shipping actions
// One retry with a timeout: a single slow or failed call used to leave the
// Delivery step empty and Place order disabled with no message.
export const listCartShippingMethods = cache(async function (cartId: string) {
  try {
    const { shipping_options } = await withRetry(
      () =>
        sdk.store.fulfillment.listCartOptions(
          { cart_id: cartId },
          { next: { tags: ["shipping"] } }
        ),
      { retries: 1, timeoutMs: 8000 }
    )
    return shipping_options
  } catch (err: any) {
    console.error("Error fetching shipping options:", err?.message)
    return null
  }
})
