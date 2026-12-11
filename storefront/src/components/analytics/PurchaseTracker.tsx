"use client"

import { useEffect, useRef } from "react"
import { setMetaUserData, trackPurchase, userDataFrom, whenTrackersReady } from "@lib/analytics/track"
import { wasEventTracked, markEventTracked } from "@lib/analytics/dedup"

export default function PurchaseTracker({ order }: { order: any }) {
  const tracked = useRef(false)

  useEffect(() => {
    if (tracked.current || !order) return

    // Meta's event-id dedup covers repeat Purchase fires (pixel-to-pixel and
    // pixel-to-CAPI), but GA4 has no such protection — a `purchase` event
    // with a repeated transaction_id is counted as new revenue every time.
    // The ref above only protects a single mount; refreshing/revisiting this
    // page creates a fresh component instance, so we also check a guard that
    // survives across mounts for the lifetime of the tab.
    if (wasEventTracked("purchases", order.id)) {
      tracked.current = true
      return
    }

    // Reopening an old order's page (e.g. from the order link in the
    // confirmation or shipped email) must not report a new sale. Meta only
    // de-duplicates the same event id for ~48h, so a reopen days later was
    // counted as an extra Purchase. Only orders placed in the last 2 hours
    // count; if the time is unknown, track as before.
    const placedAt = order.created_at ? new Date(order.created_at).getTime() : NaN
    if (Number.isFinite(placedAt) && Date.now() - placedAt > 2 * 60 * 60 * 1000) {
      tracked.current = true
      return
    }

    tracked.current = true
    // After the Onepay full-page redirect the Pixel/gtag scripts may still be
    // loading: wait for them, and only mark as sent once something fired.
    whenTrackersReady().then((ready) => {
      if (!ready) {
        tracked.current = false
        return
      }
      setMetaUserData(userDataFrom(order))
      trackPurchase(
        {
          id: order.id,
          total: order.total,
          currency: order.currency_code,
          items: order.items,
          shipping_total: order.shipping_total,
        } as any,
        order.id
      )
      markEventTracked("purchases", order.id)
    })
  }, [order])

  return null
}
