"use server"

import { sdk } from "@lib/config"
import medusaError from "@lib/util/medusa-error"
import { HttpTypes } from "@medusajs/types"
import omit from "lodash/omit"
import { revalidateTag } from "next/cache"
import { cookies as getCookies, headers as getHeaders } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"
import { getAuthHeaders, getCartId, removeCartId, setCartId } from "./cookies"
import { getProductsById } from "./products"
import { getRegion } from "./regions"
import { listCartShippingMethods } from "./fulfillment"
import { cleanPhone, isValidEmail, isValidPhone } from "@lib/util/checkout-validation"
import { guestEmailFromPhone } from "@lib/util/guest-email"
import { withRetry } from "@lib/util/with-retry"
import { COD_LIMIT_MESSAGE, isCodOverLimit, getAllPaymentPromoCodes } from "@lib/constants"

export const retrieveCart = cache(async function retrieveCart() {
  const cartId = await getCartId()

  if (!cartId) {
    return null
  }

  const authHeaders = await getAuthHeaders()
  // One retry with a timeout. Any failure here reads as "no cart": the
  // checkout page then redirects to /cart, which says the cart is empty. A
  // single slow or failed call (backend restart, deploy, load) used to send
  // a buyer who tapped Check out to an empty cart.
  return await withRetry(
    () =>
      sdk.store.cart.retrieve(
        cartId,
        { fields: "+region,+region.countries,+payment_collection.payment_sessions,+completed_at" },
        { next: { tags: ["cart"] }, ...authHeaders }
      ),
    { retries: 1, timeoutMs: 8000 }
  )
    // A completed cart already became an order (e.g. finished by the payment
    // webhook or the recovery job while the customer was away). Treat it as no
    // cart, so checkout can never take a second payment for it and the next
    // add-to-cart starts a fresh one.
    .then(({ cart }) => ((cart as any)?.completed_at ? null : cart))
    .catch(() => {
      return null
    })
})

export async function getOrSetCart(countryCode: string) {
  let cart = await retrieveCart()
  const region = await getRegion(countryCode)

  if (!region) {
    throw new Error(`Region not found for country code: ${countryCode}`)
  }

  if (!cart) {
    const cartResp = await sdk.store.cart.create({ region_id: region.id })
    cart = cartResp.cart
    await setCartId(cart.id)
    revalidateTag("cart")
  } else {
    // Re-issue the cookie: moves carts made before the SameSite change to the
    // new attributes and keeps an active cart from expiring after 7 days.
    await setCartId(cart.id)
  }

  if (cart && cart?.region_id !== region.id) {
    await sdk.store.cart.update(
      cart.id,
      { region_id: region.id },
      {},
      await getAuthHeaders()
    )
    revalidateTag("cart")
  }

  return cart
}

export async function updateCart(data: HttpTypes.StoreUpdateCart) {
  const cartId = await getCartId()
  if (!cartId) {
    throw new Error("No existing cart found, please create one before updating")
  }

  return sdk.store.cart
    .update(cartId, data, {}, await getAuthHeaders())
    .then(({ cart }) => {
      revalidateTag("cart")
      return cart
    })
    .catch(medusaError)
}

export async function addToCart({
  variantId,
  quantity,
  countryCode,
  addonIds,
}: {
  variantId: string
  quantity: number
  countryCode: string
  addonIds?: string[]
}) {
  if (!variantId) {
    throw new Error("Missing variant ID when adding to cart")
  }

  let cart = await getOrSetCart(countryCode)
  if (!cart) {
    throw new Error("Error retrieving or creating cart")
  }

  try {
    if (addonIds?.length) {
      // Bag + add-ons go through the backend so the price is worked out there.
      await sdk.client.fetch(`/store/carts/${cart.id}/addon-items`, {
        method: "POST",
        body: { variant_id: variantId, quantity, addon_ids: addonIds },
        headers: await getAuthHeaders(),
      })
    } else {
      await sdk.store.cart.createLineItem(
        cart.id,
        {
          variant_id: variantId,
          quantity,
        },
        {},
        await getAuthHeaders()
      )
    }
    revalidateTag("cart")
    revalidateTag("shipping")
  } catch (error: any) {
    const errorMsg = error?.message || error?.response?.data?.message || ""
    if (errorMsg.includes("customer_email") && errorMsg.includes("promotion")) {
      console.warn("Cart is poisoned by a stuck promotion. Clearing cart and retrying...")
      await removeCartId()
      cart = await getOrSetCart(countryCode)
      if (cart) {
        await sdk.store.cart.createLineItem(
          cart.id,
          { variant_id: variantId, quantity },
          {},
          await getAuthHeaders()
        )
        revalidateTag("cart")
        revalidateTag("shipping")
        return
      }
    }
    medusaError(error)
  }
}

export async function updateLineItem({
  lineId,
  quantity,
}: {
  lineId: string
  quantity: number
}) {
  if (!lineId) {
    throw new Error("Missing lineItem ID when updating line item")
  }

  const cartId = await getCartId()
  if (!cartId) {
    throw new Error("Missing cart ID when updating line item")
  }

  await sdk.store.cart
    .updateLineItem(cartId, lineId, { quantity }, {}, await getAuthHeaders())
    .then(() => {
      revalidateTag("cart")
      revalidateTag("shipping")
    })
    .catch(medusaError)
}

export async function deleteLineItem(lineId: string) {
  if (!lineId) {
    throw new Error("Missing lineItem ID when deleting line item")
  }

  const cartId = await getCartId()
  if (!cartId) {
    throw new Error("Missing cart ID when deleting line item")
  }

  await sdk.store.cart
    .deleteLineItem(cartId, lineId, {}, await getAuthHeaders())
    .then(() => {
      revalidateTag("cart")
      revalidateTag("shipping")
    })
    .catch(medusaError)
}

/**
 * Re-price the cart against today's real products: current prices, price lists
 * (sales), promotions and inventory. A cart line keeps the price it had when it
 * was added, so without this a sale starting/ending, a price change or a
 * discount change leaves the customer looking at stale numbers. Updating the
 * cart (even with no changes) makes Medusa refresh every line.
 */
async function repriceCart(cartId: string) {
  try {
    await sdk.store.cart.update(cartId, {}, {}, await getAuthHeaders())
    // Add-on bags and packing lines have custom prices Medusa never refreshes.
    await sdk.client
      .fetch(`/store/carts/${cartId}/reprice-extras`, { method: "POST", headers: await getAuthHeaders() })
      .catch(() => {})
    return true
  } catch {
    return false
  }
}

/** For server-rendered cart/checkout pages: the cart, re-priced with live data. */
export async function retrieveLiveCart() {
  const cart = await retrieveCart()
  if (!cart?.items?.length) return cart
  // Skip when it was just edited (it is already fresh) to spare the backend.
  const age = Date.now() - new Date((cart as any).updated_at).getTime()
  if (age < 15_000) return cart
  if (!(await repriceCart(cart.id))) return cart
  return await sdk.store.cart
    .retrieve(
      cart.id,
      { fields: "+region,+region.countries,+payment_collection.payment_sessions" },
      await getAuthHeaders()
    )
    .then(({ cart: fresh }) => fresh)
    .catch(() => cart)
}

/** For client components (cart drawer): re-price, then refresh the page data. */
export async function syncCart() {
  const cartId = await getCartId()
  if (!cartId) return
  if (await repriceCart(cartId)) revalidateTag("cart")
}

function stockIssueFor(item: any, variant: any): string | undefined {
  if (item?.metadata?.packing) return undefined
  if (!variant) return "unavailable"
  if (!variant.manage_inventory || variant.allow_backorder) return undefined
  const qty = variant.inventory_quantity ?? 0
  if (qty <= 0) return "sold_out"
  if (qty < item.quantity) return `only_${qty}`
  return undefined
}

export const enrichLineItems = cache(async function enrichLineItems(
  lineItems:
    | HttpTypes.StoreCartLineItem[]
    | HttpTypes.StoreOrderLineItem[]
    | null,
  regionId: string
) {
  if (!lineItems) return []

  // Prepare query parameters
  const queryParams = {
    ids: lineItems.map((lineItem) => lineItem.product_id!),
    regionId: regionId,
  }

  // Fetch products by their IDs
  const products = await getProductsById(queryParams)
  // If there are no line items or products, return an empty array
  if (!lineItems?.length || !products) {
    return []
  }

  // Enrich line items with product and variant information
  const enrichedItems = lineItems.map((item) => {
    const product = products.find((p: any) => p.id === item.product_id)
    const variant = product?.variants?.find(
      (v: any) => v.id === item.variant_id
    )

    // If product or variant is not found, the product is gone or unpublished
    if (!product || !variant) {
      return { ...item, stock_issue: stockIssueFor(item, null) }
    }

    // If product and variant are found, enrich the item
    return {
      ...item,
      stock_issue: stockIssueFor(item, variant),
      variant: {
        ...variant,
        product: omit(product, "variants"),
      },
    }
  }) as HttpTypes.StoreCartLineItem[]

  return enrichedItems
})

// Single source of truth for "the current cart with enriched line items" —
// previously copy-pasted (with slightly different null-handling) in the cart
// page, checkout page, and the nav's CartButton.
export const getCart = cache(async function getCart() {
  const cart = await retrieveCart()

  if (!cart) {
    return null
  }

  if (cart.items?.length) {
    cart.items = await enrichLineItems(cart.items, cart.region_id!)
  }

  return cart
})

export async function setShippingMethod({
  cartId,
  shippingMethodId,
}: {
  cartId: string
  shippingMethodId: string
}) {
  return sdk.store.cart
    .addShippingMethod(
      cartId,
      { option_id: shippingMethodId },
      {},
      await getAuthHeaders()
    )
    .then(() => {
      revalidateTag("cart")
    })
    .catch(medusaError)
}

export async function initiatePaymentSession(
  cart: HttpTypes.StoreCart,
  data: {
    provider_id: string
    data?: Record<string, unknown>
  }
) {

  try {
    const authHeaders = await getAuthHeaders()
    const resp = await sdk.store.payment.initiatePaymentSession(cart, data, {}, authHeaders)

    revalidateTag("cart")

    // Hand the freshly-created session straight back to the client instead of
    // making it wait for the cart to revalidate/refetch (a second, heavier round
    // trip) before it can read the session off the `cart` prop. That extra hop is
    // what was keeping the "Place order" button disabled for several seconds after
    // the payment provider had already responded.
    // Do NOT return `resp` directly — SDK response objects may contain
    // non-serializable properties which causes Next.js Server Actions to crash
    // during serialization. Pull out only the plain fields the client needs.
    const sessions = resp?.payment_collection?.payment_sessions ?? []
    const newSession = sessions
      .filter((s: any) => s.provider_id === data.provider_id)
      .sort(
        (a: any, b: any) =>
          new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime()
      )
      .pop()

    return {
      success: true,
      session: newSession
        ? JSON.parse(
            JSON.stringify({
              id: newSession.id,
              provider_id: newSession.provider_id,
              status: newSession.status,
              data: newSession.data,
            })
          )
        : null,
    }
  } catch (error: any) {
    // Do NOT re-throw here. Throwing from a server action bypasses the client
    // .catch() handler and triggers Next.js's error boundary, showing the
    // cryptic "An error occurred in the Server Components render" message.
    // Instead, return a structured error so the client can handle it gracefully.
    const message =
      error?.message ??
      error?.response?.data?.message ??
      "Failed to initialize payment session"
    console.error("[initiatePaymentSession] Error:", message, error)
    return { error: message }
  }
}

const CARD_PROMO_TYPED_MESSAGE =
  "This discount is applied automatically when you pay by card. It can't be entered as a code."

// Payment-method discounts (card 5% etc.) are applied only by the checkout
// when that method is chosen. Anything typed by a customer is refused.
export async function applyPromotions(codes: string[], opts?: { typed?: string }) {
  if (opts?.typed) {
    const reserved = getAllPaymentPromoCodes().map((c) => c.toUpperCase())
    if (reserved.includes(opts.typed.trim().toUpperCase())) {
      return { error: CARD_PROMO_TYPED_MESSAGE }
    }
  }
  const cartId = await getCartId()
  if (!cartId) {
    return { error: "No existing cart found" }
  }

  try {
    await updateCart({ promo_codes: codes })
    return { success: true }
  } catch (error: any) {
    let errorMessage = error.message || "We couldn't apply that promotion right now."
    if (errorMessage.includes("customer_email") && errorMessage.includes("required")) {
      errorMessage = "Please enter your email address before applying this promo code."
    } else if (errorMessage.toLowerCase().includes("invalid") || errorMessage.toLowerCase().includes("not found")) {
      errorMessage = "This promo code doesn't seem to be valid. Please check and try again."
    } else if (errorMessage.toLowerCase().includes("already applied")) {
      errorMessage = "This promo code is already applied to your cart."
    }
    return { error: errorMessage }
  }
}

export async function applyGiftCard(code: string) {
  //   const cartId = getCartId()
  //   if (!cartId) return "No cartId cookie found"
  //   try {
  //     await updateCart(cartId, { gift_cards: [{ code }] }).then(() => {
  //       revalidateTag("cart")
  //     })
  //   } catch (error: any) {
  //     throw error
  //   }
}

export async function removeDiscount(code: string) {
  // const cartId = getCartId()
  // if (!cartId) return "No cartId cookie found"
  // try {
  //   await deleteDiscount(cartId, code)
  //   revalidateTag("cart")
  // } catch (error: any) {
  //   throw error
  // }
}

export async function removeGiftCard(
  codeToRemove: string,
  giftCards: any[]
  // giftCards: GiftCard[]
) {
  //   const cartId = getCartId()
  //   if (!cartId) return "No cartId cookie found"
  //   try {
  //     await updateCart(cartId, {
  //       gift_cards: [...giftCards]
  //         .filter((gc) => gc.code !== codeToRemove)
  //         .map((gc) => ({ code: gc.code })),
  //     }).then(() => {
  //       revalidateTag("cart")
  //     })
  //   } catch (error: any) {
  //     throw error
  //   }
}

export async function submitPromotionForm(
  currentState: unknown,
  formData: FormData
) {
  const code = formData.get("code") as string
  try {
    const res = await applyPromotions([code], { typed: code })
    if (res.error) {
      return res.error
    }
  } catch (e: any) {
    return e.message
  }
}

// TODO: Pass a POJO instead of a form entity here
export async function setAddresses(currentState: unknown, formData: FormData) {
  try {
    if (!formData) {
      throw new Error("No form data found when setting addresses")
    }
    const cartId = await getCartId()
    if (!cartId) {
      throw new Error("No existing cart found when setting addresses")
    }

    const data = {
      shipping_address: {
        first_name: formData.get("shipping_address.first_name"),
        last_name: formData.get("shipping_address.last_name"),
        address_1: formData.get("shipping_address.address_1"),
        address_2: "",
        company: formData.get("shipping_address.company"),
        postal_code: formData.get("shipping_address.postal_code"),
        city: formData.get("shipping_address.city"),
        country_code: formData.get("shipping_address.country_code"),
        phone: formData.get("shipping_address.phone"),
      },
      email: formData.get("email"),
    } as any

    // Never overwrite a saved phone with a blank one (a half-filled or racing
    // form must not wipe the number the customer already gave us).
    {
      const typed = cleanPhone(String(formData.get("shipping_address.phone") ?? ""))
      if (typed) {
        data.shipping_address.phone = typed
      } else {
        const existing = await sdk.store.cart
          .retrieve(cartId, { fields: "id,shipping_address.phone,billing_address.phone,metadata" }, await getAuthHeaders())
          .then((r: any) => r.cart)
          .catch(() => null)
        const keep = existing?.shipping_address?.phone || existing?.billing_address?.phone || existing?.metadata?.contact_phone
        if (keep) data.shipping_address.phone = keep
      }
      // Backup copy that travels with the cart onto the order (cart metadata is
      // copied to order metadata), so the number is never lost even if the
      // address record is.
      if (data.shipping_address.phone) data.metadata = { contact_phone: data.shipping_address.phone }
      // Email is optional at checkout. Left empty, store a phone-based
      // placeholder so Medusa and the gateways still get an email field
      // (the backend never mails it). Nothing to store yet without a full phone.
      // Never send an email Medusa will reject ("nadun@gma" while typing):
      // the whole cart update fails with it, so the address, delivery and
      // payment step never save. Keep the cart's current email instead; the
      // email box shows its own error and Place order waits for it.
      {
        const typedEmail = String(formData.get("email") ?? "").trim()
        if (isValidEmail(typedEmail)) data.email = typedEmail
        else if (!typedEmail && isValidPhone(data.shipping_address.phone)) {
          data.email = guestEmailFromPhone(data.shipping_address.phone)
        } else delete data.email
      }
      // Optional second number (blank clears it).
      const phone2 = cleanPhone(String(formData.get("shipping_address.phone_2") ?? ""))
      data.metadata = { ...(data.metadata || {}), contact_phone_2: isValidPhone(phone2) ? phone2 : "" }
      // Meta match keys ride along with the address save, so the card
      // payment finish doesn't need an extra cart update.
      data.metadata = { ...(await metaMatchKeys()), ...data.metadata }
    }

    // Trans Express city id picked in the checkout city box. Kept on the
    // address and on the cart (cart metadata is copied onto the order), so
    // the parcel can be booked without anyone guessing the city again.
    {
      const teCityId = Number(formData.get("shipping_address.te_city_id") || 0)
      if (teCityId > 0) {
        data.shipping_address.metadata = { te_city_id: teCityId }
        data.metadata = { ...(data.metadata || {}), te_city_id: teCityId, te_city: data.shipping_address.city }
      }
    }

    const sameAsBilling = formData.get("same_as_billing")
    if (sameAsBilling === "on") data.billing_address = data.shipping_address

    if (sameAsBilling !== "on")
      data.billing_address = {
        first_name: formData.get("billing_address.first_name"),
        last_name: formData.get("billing_address.last_name"),
        address_1: formData.get("billing_address.address_1"),
        address_2: "",
        company: formData.get("billing_address.company"),
        postal_code: formData.get("billing_address.postal_code"),
        city: formData.get("billing_address.city"),
        country_code: formData.get("billing_address.country_code"),
        phone: cleanPhone(String(formData.get("billing_address.phone") ?? "")) || data.shipping_address.phone,
      }
    await updateCart(data)

    // Clear the shipping options cache since the address just changed
    revalidateTag("shipping")

    // Automatically select the first available shipping method to bypass the delivery step
    try {
      const shippingMethods = await listCartShippingMethods(cartId)
      if (shippingMethods && shippingMethods.length > 0) {
        await setShippingMethod({ cartId, shippingMethodId: shippingMethods[0].id })
      }
    } catch (shippingErr: any) {
      // Non-fatal: address was saved successfully; shipping auto-select failed.
      // Surface a warning but do not block the address step.
      console.warn("[setAddresses] Shipping auto-select failed:", shippingErr?.message)
    }
  } catch (e: any) {
    return e.message
  }

  return null
}

/**
 * Throws if any product line in the cart is out of stock (or short on stock).
 * Called before the customer is sent to pay, so nobody pays for an item that
 * can no longer be fulfilled.
 */
export async function assertCartContactSaved() {
  const cartId = await getCartId()
  if (!cartId) return
  const fresh: any = await sdk.store.cart
    .retrieve(cartId, { fields: "id,shipping_address.phone,billing_address.phone,metadata" }, await getAuthHeaders())
    .then((r: any) => r.cart)
    .catch(() => null)
  if (!fresh) return
  const phone = fresh.shipping_address?.phone || fresh.billing_address?.phone
  if (!isValidPhone(phone)) {
    throw new Error("We could not save your phone number. Please re-enter it so we can contact you about your delivery.")
  }
}

export async function assertCartInStock() {
  const cartId = await getCartId()
  if (!cartId) return

  // Re-price against live data right before paying; if the total moved, stop and
  // let the customer see the new price instead of charging something different.
  {
    const getTotal = async () =>
      sdk.store.cart
        .retrieve(cartId, { fields: "id,total" }, await getAuthHeaders())
        .then((r: any) => r.cart?.total)
        .catch(() => undefined)
    const before = await getTotal()
    if (await repriceCart(cartId)) {
      const after = await getTotal()
      if (before !== undefined && after !== undefined && Math.round(before) !== Math.round(after)) {
        revalidateTag("cart")
        throw new Error("Some prices or discounts just changed, so your total was updated. Please review your order and press pay again.")
      }
    }
  }
  const cart: any = await sdk.store.cart
    .retrieve(
      cartId,
      { fields: "id,region_id,items.id,items.title,items.quantity,items.variant_id,items.product_id,items.metadata" },
      await getAuthHeaders()
    )
    .then((r: any) => r.cart)
    .catch(() => null)
  if (!cart?.items?.length) return

  const lines = cart.items.filter((i: any) => !i.metadata?.packing && i.variant_id)
  const productIds = Array.from(new Set(lines.map((i: any) => i.product_id).filter(Boolean))) as string[]
  if (!productIds.length) return

  let products: any[]
  try {
    products = await sdk.store.product
      .list({
        id: productIds,
        region_id: cart.region_id,
        limit: productIds.length,
        fields: "id,title,+variants.inventory_quantity,+variants.manage_inventory,+variants.allow_backorder",
      })
      .then((r: any) => r.products)
  } catch {
    // Can't verify right now: don't block the customer, the backend still validates on completion.
    return
  }

  const variants = new Map<string, any>()
  products.forEach((p) => p.variants?.forEach((v: any) => variants.set(v.id, v)))

  const bad: string[] = []
  for (const line of lines) {
    const v = variants.get(line.variant_id)
    if (!v) {
      bad.push(`${line.title} (no longer available)`)
      continue
    }
    if (!v.manage_inventory || v.allow_backorder) continue
    const qty = v.inventory_quantity ?? 0
    if (qty <= 0) bad.push(`${line.title} (sold out)`)
    else if (qty < line.quantity) bad.push(`${line.title} (only ${qty} left)`)
  }
  if (bad.length) {
    throw new Error(
      `Sorry, some items just sold out: ${bad.join(", ")}. Please remove or update them in your cart before paying.`
    )
  }
}

/**
 * Pre-flight check that RETURNS the friendly message instead of throwing.
 * Next.js masks messages thrown from server actions in production, so the
 * customer would only see a generic error. Never throws except on redirect.
 */
/** True when the cart is set to pay by cash on delivery and is over the COD limit. */
async function codOverLimit(cartId: string): Promise<boolean> {
  const c = await sdk.store.cart
    .retrieve(cartId, { fields: "id,total,*payment_collection.payment_sessions" }, await getAuthHeaders())
    .then((r: any) => r.cart)
    .catch(() => null)
  if (!c) return false
  // Only the most recent live session counts: a stale COD session left
  // behind after switching to card/Koko/Mintpay must not block that payment.
  const live = (c.payment_collection?.payment_sessions ?? [])
    .filter((s: any) => s.status !== "canceled" && s.status !== "error")
    .sort((a: any, b: any) => +new Date(b.created_at || 0) - +new Date(a.created_at || 0))
  const cod = String(live[0]?.provider_id || "").startsWith("pp_system_default")
  return cod && isCodOverLimit(c.total)
}

export async function checkCartReady(): Promise<{ error?: string }> {
  try {
    await assertCartContactSaved()
    await assertCartInStock()
    const cartId = await getCartId()
    if (cartId) {
      const fresh = await sdk.store.cart
        .retrieve(cartId, { fields: "id,shipping_address.phone,billing_address.phone" }, await getAuthHeaders())
        .then((r: any) => r.cart)
        .catch(() => null)
      if (fresh && !fresh.shipping_address?.phone && !fresh.billing_address?.phone) {
        return { error: "Please enter your phone number so we can contact you about your delivery." }
      }
      if (await codOverLimit(cartId)) return { error: COD_LIMIT_MESSAGE }
    }
    return {}
  } catch (err: any) {
    return { error: err?.message || "Please check your details and try again." }
  }
}

/**
 * Onepay: validate the cart and create a fresh payment link in ONE round trip,
 * right when the customer clicks Place order. Creating the link on click (not
 * in the background) means it always matches the final total, so a promo or
 * address save can't swap it out from under a customer who is paying.
 */
export async function startOnepayCheckout(): Promise<
  { error: string } | { redirect_url: string; txn_id: string; session_id: string }
> {
  // Same checks as checkCartReady, run in parallel (the COD limit doesn't
  // apply to card payments). This is the slow part of opening the popup.
  try {
    await Promise.all([assertCartContactSaved(), assertCartInStock()])
  } catch (err: any) {
    return { error: err?.message || "Please check your details and try again." }
  }
  const cartId = await getCartId()
  if (!cartId) return { error: "Your cart has expired. Please refresh the page." }
  try {
    const headers = await getAuthHeaders()
    const { cart } = await sdk.store.cart.retrieve(
      cartId,
      { fields: "*payment_collection,*payment_collection.payment_sessions,*shipping_address,*billing_address,email,total,currency_code,customer_id,created_at,updated_at,completed_at" },
      headers
    )
    if ((cart as any).completed_at) {
      return { error: "This order has already been placed. Please check your email or your orders." }
    }
    // Call the SDK directly (not initiatePaymentSession): that helper
    // revalidates the cart tag, which makes Next re-render the whole checkout
    // inside this response and was a big part of the popup delay. The page
    // doesn't need the new session; placeOrder revalidates later.
    const resp = await sdk.store.payment.initiatePaymentSession(
      cart as any,
      {
        provider_id: "pp_onepay_onepay",
        data: {
          billing_address: cart.billing_address,
          shipping_address: cart.shipping_address,
          email: cart.email,
          cart_id: cart.id,
        },
      },
      {},
      headers
    )
    const session: any = (resp?.payment_collection?.payment_sessions ?? [])
      .filter((x: any) => x.provider_id === "pp_onepay_onepay")
      .sort((a: any, b: any) => new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime())
      .pop()
    const data: any = session?.data ?? {}
    if (!session || !data.redirect_url || !data.ipg_transaction_id) {
      return { error: "Could not start the card payment. Please try again." }
    }
    return {
      redirect_url: String(data.redirect_url),
      txn_id: String(data.ipg_transaction_id),
      session_id: String(session.id),
    }
  } catch (err: any) {
    return { error: err?.message || "Could not start the card payment. Please try again." }
  }
}

/** Meta CAPI match keys for the order (copied cart -> order metadata). */
async function metaMatchKeys(): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  try {
    const cookieStore = await getCookies()
    const headersList = await getHeaders()
    const fbc = cookieStore.get("_fbc")?.value
    const fbp = cookieStore.get("_fbp")?.value
    const forwardedFor = headersList.get("x-forwarded-for")
    const clientIp =
      forwardedFor?.split(",")[0]?.trim() || headersList.get("x-real-ip") || undefined
    const eventSourceUrl = headersList.get("referer") || undefined
    const ua = headersList.get("user-agent") || undefined
    if (ua) out.client_user_agent = ua.slice(0, 512)
    const gaCookie = cookieStore.get("_ga")?.value
    if (gaCookie) out.ga_client_id = gaCookie
    if (fbc) out.fbc = fbc
    if (fbp) out.fbp = fbp
    const ttclid = cookieStore.get("ttclid")?.value
    const ttp = cookieStore.get("_ttp")?.value
    if (ttclid) out.ttclid = ttclid
    if (ttp) out.ttp = ttp
    if (clientIp) out.client_ip_address = clientIp
    if (eventSourceUrl) out.event_source_url = eventSourceUrl
  } catch {}
  return out
}

export async function placeOrder() {
  const cartId = await getCartId()
  if (!cartId) {
    throw new Error("No existing cart found when placing an order")
  }

  await assertCartInStock()
  await assertCartContactSaved()
  if (await codOverLimit(cartId)) throw new Error(COD_LIMIT_MESSAGE)

  // Never complete an order that has no phone number: re-read the cart fresh
  // (not the cached copy) and heal/validate it first.
  {
    const fresh = await sdk.store.cart
      .retrieve(cartId, { fields: "id,shipping_address.*,billing_address.*" }, await getAuthHeaders())
      .then((r: any) => r.cart)
      .catch(() => null)
    if (fresh) {
      const shipPhone = fresh.shipping_address?.phone
      const billPhone = fresh.billing_address?.phone
      if (!shipPhone && !billPhone) {
        throw new Error("Please enter your phone number so we can contact you about your delivery.")
      }
      if (!shipPhone || !billPhone) {
        const phone = shipPhone || billPhone
        const pick = (a: any) => ({
          first_name: a?.first_name, last_name: a?.last_name, address_1: a?.address_1,
          address_2: a?.address_2 ?? "", company: a?.company, postal_code: a?.postal_code,
          city: a?.city, country_code: a?.country_code, phone,
        })
        await updateCart({
          ...(shipPhone ? {} : { shipping_address: pick(fresh.shipping_address) }),
          ...(billPhone ? {} : { billing_address: pick(fresh.billing_address) }),
        } as any)
      }
    }
  }

  // Carry Meta match-key parameters through onto the order (cart.metadata is
  // copied verbatim to order.metadata on completion), since the order.placed
  // subscriber that fires the Conversions API Purchase event has no access to
  // the original request's cookies/IP. _fbc/_fbp are captured as early as
  // possible client-side by MetaParamSync; client_ip_address is taken from the
  // request that's actually completing checkout, which is more reliable than
  // a client-side IP echo call.
  try {
    const cookieStore = await getCookies()
    const headersList = await getHeaders()

    const fbc = cookieStore.get("_fbc")?.value
    const fbp = cookieStore.get("_fbp")?.value
    const forwardedFor = headersList.get("x-forwarded-for")
    const clientIp =
      forwardedFor?.split(",")[0]?.trim() ||
      headersList.get("x-real-ip") ||
      undefined
    const eventSourceUrl = headersList.get("referer") || undefined

    const metaMetadata: Record<string, string> = {}
    if (fbc) metaMetadata.fbc = fbc
    if (fbp) metaMetadata.fbp = fbp
    const ttclid = cookieStore.get("ttclid")?.value
    const ttp = cookieStore.get("_ttp")?.value
    if (ttclid) metaMetadata.ttclid = ttclid
    if (ttp) metaMetadata.ttp = ttp
    if (clientIp) metaMetadata.client_ip_address = clientIp
    if (eventSourceUrl) metaMetadata.event_source_url = eventSourceUrl
    const ua = headersList.get("user-agent")
    if (ua) metaMetadata.client_user_agent = ua.slice(0, 512)
    const gaCookie = cookieStore.get("_ga")?.value
    if (gaCookie) metaMetadata.ga_client_id = gaCookie

    if (Object.keys(metaMetadata).length > 0) {
      await updateCart({ metadata: metaMetadata })
    }
  } catch (err) {
    console.warn("[Meta CAPI] Failed to attach tracking metadata to cart:", err)
  }

  const cartRes = await sdk.store.cart
    .complete(cartId, {}, await getAuthHeaders())
    .then((cartRes) => {
      revalidateTag("cart")
      return cartRes
    })
    .catch(medusaError)

  if (cartRes?.type === "order") {
    const countryCode =
      cartRes.order.shipping_address?.country_code?.toLowerCase()
    await removeCartId()
    redirect(`/${countryCode}/order/confirmed/${cartRes?.order.id}`)
  }

  return cartRes.cart
}

/**
 * Updates the countrycode param and revalidates the regions cache
 * @param regionId
 * @param countryCode
 */
export async function updateRegion(countryCode: string, currentPath: string) {
  const cartId = await getCartId()
  const region = await getRegion(countryCode)

  if (!region) {
    throw new Error(`Region not found for country code: ${countryCode}`)
  }

  if (cartId) {
    await updateCart({ region_id: region.id })
    revalidateTag("cart")
  }

  revalidateTag("regions")
  revalidateTag("products")

  redirect(`/${countryCode}${currentPath}`)
}


/** Packing extras at checkout (box, bag...). [] = standard packing only. */
export async function setPacking(packingIds: string[]) {
  const cartId = await getCartId()
  if (!cartId) throw new Error("No cart")
  await sdk.client.fetch(`/store/carts/${cartId}/packing`, {
    method: "POST",
    body: { packing_ids: packingIds },
    headers: await getAuthHeaders(),
  })
  revalidateTag("cart")
}
