"use client"

import { useEffect, useRef } from "react"

type Flake = {
  x: number
  y: number
  r: number
  speed: number
  drift: number
  phase: number
  alpha: number
}

/**
 * Light, decorative snowfall. Kept deliberately small and sparse so it never
 * competes with product photos: a few dozen soft dots, capped DPR, paused when
 * the tab is hidden, and never intercepts clicks.
 */
export default function SnowCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let width = 0
    let height = 0
    let flakes: Flake[] = []
    let raf = 0
    let last = 0
    let running = true

    const makeFlake = (anywhere: boolean): Flake => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -10,
      r: 1 + Math.random() * 2.2,
      speed: 18 + Math.random() * 32, // px per second
      drift: 6 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.45 + Math.random() * 0.4,
    })

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Fewer flakes on phones: roughly one per 32px of width, 14 to 42.
      const count = Math.max(14, Math.min(42, Math.round(width / 32)))
      flakes = Array.from({ length: count }, () => makeFlake(true))
    }

    const draw = (t: number) => {
      if (!running) return
      const dt = last ? Math.min((t - last) / 1000, 0.05) : 0
      last = t
      ctx.clearRect(0, 0, width, height)
      for (const f of flakes) {
        f.y += f.speed * dt
        f.phase += dt * 0.9
        const x = f.x + Math.sin(f.phase) * f.drift
        if (f.y - f.r > height) Object.assign(f, makeFlake(false))

        // A faint grey halo keeps white flakes visible on the light pages.
        ctx.beginPath()
        ctx.arc(x, f.y, f.r + 0.8, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(110, 120, 130, ${f.alpha * 0.18})`
        ctx.fill()
        ctx.beginPath()
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`
        ctx.fill()
      }
      raf = requestAnimationFrame(draw)
    }

    const onVisibility = () => {
      if (document.hidden) {
        running = false
        cancelAnimationFrame(raf)
      } else if (!running) {
        running = true
        last = 0
        raf = requestAnimationFrame(draw)
      }
    }

    resize()
    raf = requestAnimationFrame(draw)
    window.addEventListener("resize", resize)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", resize)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-testid="seasonal-snow"
      className="pointer-events-none fixed inset-0 z-[55]"
    />
  )
}
