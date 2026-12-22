/**
 * Email is optional at checkout. When it is left empty we store a placeholder
 * built from the phone number, so Medusa and the payment gateways still get an
 * email field. The backend never sends mail to it and it is never shown back
 * to the customer or used for ad matching. Keep in sync with
 * backend/src/lib/guest-email.ts.
 */
export const GUEST_EMAIL_DOMAIN = "guest.cardle.lk"

export const isGuestPlaceholderEmail = (email?: string | null): boolean =>
  !!email && email.trim().toLowerCase().endsWith(`@${GUEST_EMAIL_DOMAIN}`)

/** 0771234567 / +94771234567 -> 94771234567@guest.cardle.lk */
export const guestEmailFromPhone = (phone?: string | null): string | null => {
  const digits = String(phone ?? "").replace(/\D/g, "")
  if (!digits) return null
  const intl = digits.startsWith("94") ? digits : digits.startsWith("0") ? `94${digits.slice(1)}` : `94${digits}`
  return `${intl}@${GUEST_EMAIL_DOMAIN}`
}

/** What to show in the email box: never the placeholder. */
export const visibleEmail = (email?: string | null): string =>
  email && !isGuestPlaceholderEmail(email) ? email : ""
