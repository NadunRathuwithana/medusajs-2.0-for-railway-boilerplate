/**
 * Checkout lets COD buyers leave email empty. The storefront then stores a
 * placeholder built from their phone (94771234567@guest.cardle.lk) so Medusa
 * and the payment gateways still get an email field. Nothing is ever sent to
 * these addresses and they are never used for ad matching.
 */
export const GUEST_EMAIL_DOMAIN = "guest.cardle.lk"

export const isGuestPlaceholderEmail = (email?: string | null): boolean =>
  !!email && email.trim().toLowerCase().endsWith(`@${GUEST_EMAIL_DOMAIN}`)
