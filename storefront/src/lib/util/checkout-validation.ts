// Shared "is this cart actually ready to complete checkout" logic, used by
// both the Payment step's submit-button gating (payment-button) and the
// Review step's warning banner (review) — previously these were two
// separate, shallower checks (e.g. `!cart.shipping_address` only checked
// the object existed, not that its fields were filled in) that could
// disagree, letting a cart with blank/invalid contact fields reach
// placeOrder() anyway.

const PHONE_PATTERN = /^(0\d{9}|(\+94|94)\d{9})$/
// Same rule as Medusa's cart validator (zod 3.25 .email()). Anything looser
// ("nadun@gmail.c" while typing) passed here but made the backend reject the
// whole address save.
const EMAIL_PATTERN = /^(?!\.)(?!.*\.\.)([A-Z0-9_'+\-\.]*)[A-Z0-9_+-]@([A-Z0-9][A-Z0-9\-]*\.)+[A-Z]{2,}$/i

export function cleanPhone(val: string): string {
  if (!val) return ""
  const hasLeadingPlus = val.trim().startsWith("+")
  const digitsOnly = val.replace(/\D/g, "")
  if (hasLeadingPlus) return `+${digitsOnly}`
  // 9-digit mobile typed without the leading 0 (771234567) -> 0771234567
  if (/^7\d{8}$/.test(digitsOnly)) return `0${digitsOnly}`
  return digitsOnly
}

export function isValidPhone(phone?: string | null): boolean {
  return !!phone && PHONE_PATTERN.test(cleanPhone(phone))
}

export function isValidEmail(email?: string | null): boolean {
  return !!email && EMAIL_PATTERN.test(email.trim())
}

function isAddressComplete(address?: {
  first_name?: string | null
  last_name?: string | null
  address_1?: string | null
  city?: string | null
  postal_code?: string | null
  country_code?: string | null
  phone?: string | null
} | null): boolean {
  // Last name and postal code are optional: many buyers don't know their
  // postal code, and the courier books by city.
  return !!(
    address?.first_name &&
    address?.address_1 &&
    address?.city &&
    address?.country_code &&
    isValidPhone(address?.phone)
  )
}

/**
 * True when the cart has an email (a real one, or the phone-based guest
 * placeholder saved when the box was left empty) plus complete shipping and
 * billing addresses (first name, address line, city, country, valid phone).
 * Does not check shipping method — see isCheckoutIncomplete for that.
 */
export function isCartAddressesComplete(cart: any): boolean {
  return !!(
    cart &&
    isValidEmail(cart.email) &&
    isAddressComplete(cart.shipping_address) &&
    isAddressComplete(cart.billing_address)
  )
}

/**
 * True when the cart is missing (or has invalid) required checkout details —
 * email, shipping address, billing address, or a selected shipping method
 * (unless the order is fully paid by gift card, which skips shipping).
 */
export function isCheckoutIncomplete(cart: any): boolean {
  if (!cart) return true

  const paidByGiftcard =
    cart.gift_cards && cart.gift_cards.length > 0 && cart.total === 0

  return (
    !isCartAddressesComplete(cart) ||
    ((cart.shipping_methods?.length ?? 0) < 1 && !paidByGiftcard)
  )
}

/**
 * Same completeness check as isCheckoutIncomplete, but reads straight off a
 * live <form>'s FormData instead of the (server-round-trip-lagged) cart
 * object — used to validate the Addresses form's *current on-screen*
 * values instantly, on every keystroke, with zero network involved. This
 * is what lets the Payment step's submit button react in real time the
 * moment a required field is cleared, instead of only catching it after
 * the debounced save reaches the server.
 */
export function isAddressFormDataComplete(fd: FormData, prefix: string): boolean {
  const get = (key: string) => ((fd.get(`${prefix}.${key}`) as string) || "").trim()
  return !!(
    get("first_name") &&
    get("address_1") &&
    // The city box nudges customers to pick from the list but never blocks an
    // order: an unpicked city is caught in Ops before the parcel is booked.
    get("city") &&
    get("country_code") &&
    isValidPhone(get("phone"))
  )
}

export function isAddressesFormComplete(fd: FormData): boolean {
  const email = ((fd.get("email") as string) || "").trim()
  const sameAsBilling = fd.get("same_as_billing") === "on"

  // Email is optional (COD buyers often have none); if typed it must be valid.
  if (email && !isValidEmail(email)) return false
  if (!isAddressFormDataComplete(fd, "shipping_address")) return false
  // Optional second phone: empty is fine, but if typed it must be valid.
  const phone2 = ((fd.get("shipping_address.phone_2") as string) || "").trim()
  if (phone2 && !isValidPhone(phone2)) return false
  if (!sameAsBilling && !isAddressFormDataComplete(fd, "billing_address")) return false

  return true
}
