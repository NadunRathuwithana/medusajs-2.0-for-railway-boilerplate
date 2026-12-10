"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

const SnowCanvas = dynamic(() => import("./snow-canvas"), { ssr: false })

/**
 * Festive snowfall, on by default from 1 Dec to 6 Jan (Sri Lanka time).
 * NEXT_PUBLIC_SEASONAL_SNOW=on forces it on, =off turns it off.
 * Skipped for visitors who ask for reduced motion, and only loaded after the
 * page is idle so it never affects first paint.
 */
function inSeason(now: Date) {
  // Shift to Asia/Colombo (UTC+5:30) without relying on Intl time zone data.
  const lk = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60_000)
  const m = lk.getMonth() // 0 = Jan
  const d = lk.getDate()
  return m === 11 || (m === 0 && d <= 6)
}

export default function SeasonalSnow() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const flag = process.env.NEXT_PUBLIC_SEASONAL_SNOW
    if (flag === "off") return
    if (flag !== "on" && !inSeason(new Date())) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const start = () => setShow(true)
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(start, { timeout: 3000 })
      return () => w.cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(start, 1500)
    return () => window.clearTimeout(id)
  }, [])

  return show ? <SnowCanvas /> : null
}
