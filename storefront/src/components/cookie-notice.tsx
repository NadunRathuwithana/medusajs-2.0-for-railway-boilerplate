"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

const KEY = "cardle_cookie_notice"

/**
 * Plain notice (PDPA): tells visitors about analytics cookies, links the privacy policy.
 *
 * It must never sit on top of a button that sells. It used to be z-[90] and
 * covered the cart drawer's "Check out" button and the sticky mobile
 * Add to Cart bar on every first visit (every ad click). Now it:
 *  - sits under every drawer, dialog and sticky bar (z-40),
 *  - is one slim row on phones,
 *  - is not shown on checkout and order pages.
 */
export default function CookieNotice() {
  const pathname = usePathname() || ""
  const [show, setShow] = useState(false)
  useEffect(() => {
    try {
      setShow(localStorage.getItem(KEY) !== "1")
    } catch {}
  }, [])

  const onPurchasePath = /\/(checkout|order)(\/|$)/.test(pathname)
  if (!show || onPurchasePath) return null

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="fixed inset-x-0 bottom-0 z-40 px-3 sm:px-4 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 sm:pt-3 bg-white/95 backdrop-blur border-t border-gray-200 shadow-[0_-2px_12px_rgba(0,0,0,0.06)]"
    >
      <div className="mx-auto max-w-5xl flex flex-row items-center gap-3 text-xs sm:text-sm text-gray-700">
        <p className="flex-1 leading-snug">
          We use cookies, the Meta Pixel and Google Analytics to measure our ads.{" "}
          <a href="/lk/privacy" className="underline">Privacy policy</a>
        </p>
        <button
          onClick={() => {
            try { localStorage.setItem(KEY, "1") } catch {}
            setShow(false)
          }}
          className="shrink-0 h-9 sm:h-11 px-4 sm:px-5 rounded-full bg-black text-white text-xs sm:text-sm font-medium"
        >
          Got it
        </button>
      </div>
    </div>
  )
}
