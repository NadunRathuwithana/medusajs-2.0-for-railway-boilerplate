import { Metadata } from "next"
import { resetPaymentSession } from "../return/actions"

export const metadata: Metadata = {
  title: { absolute: "Payment Cancelled | Cardle" },
  description: "Koko payment cancelled",
}

/**
 * Koko _cancelUrl handler.
 *
 * Koko redirects the customer here if they cancel on the Koko payment page.
 * Their cart is still intact — they can go back to checkout and try again.
 * Needs the cart cookie on a cross-site arrival, hence SameSite=Lax.
 */
export default async function KokoCancelPage() {
  // Drop the cancelled Koko session (like the Mintpay fail page does), so
  // "Return to Checkout" starts a fresh one instead of re-posting the old one.
  await resetPaymentSession().catch(() => {})

  return (
    <div className="max-w-lg mx-auto py-16 text-center">
      <div className="mb-6">
        <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center">
          <svg
            className="w-8 h-8 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </div>
      </div>

      <h1 className="text-2xl font-semibold mb-4">Payment Cancelled</h1>
      <p className="text-gray-600 mb-6">
        You cancelled the Koko payment. Your cart is still saved — you can
        complete your order whenever you&apos;re ready.
      </p>

      <a
        href="/lk/checkout?step=payment"
        className="px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-900 transition-colors"
      >
        Return to Checkout
      </a>
    </div>
  )
}
