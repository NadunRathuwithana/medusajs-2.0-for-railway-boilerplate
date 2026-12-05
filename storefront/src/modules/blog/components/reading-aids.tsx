"use client"

import { useEffect, useState } from "react"

/** Thin bar along the top of the screen showing how far through the post you are. */
export function ReadingProgress() {
  const [p, setP] = useState(0)
  useEffect(() => {
    const el = document.getElementById("post-body")
    if (!el) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const total = r.height - window.innerHeight
        setP(total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1)
      })
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])
  return (
    <div aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[3px] bg-transparent pointer-events-none">
      <div className="h-full bg-[#111111] origin-left transition-transform duration-150" style={{ transform: `scaleX(${p})` }} />
    </div>
  )
}

/** "On this page" list built from the post's h2s, highlighting the one in view. */
export function OnThisPage() {
  const [items, setItems] = useState<{ id: string; text: string }[]>([])
  const [active, setActive] = useState<string>("")

  useEffect(() => {
    const hs = Array.from(document.querySelectorAll<HTMLHeadingElement>("#post-body h2[id]"))
    setItems(hs.map((h) => ({ id: h.id, text: h.textContent || "" })))
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (vis[0]) setActive(vis[0].target.id)
      },
      { rootMargin: "-20% 0px -70% 0px" }
    )
    hs.forEach((h) => io.observe(h))
    return () => io.disconnect()
  }, [])

  if (items.length < 3) return null
  return (
    <nav aria-label="On this page">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-4">On this page</p>
      <ul className="flex flex-col border-l border-gray-200">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              className={`-ml-px block border-l-2 py-1.5 pl-4 text-sm leading-snug transition-colors ${
                active === it.id
                  ? "border-[#111111] font-semibold text-[#111111]"
                  : "border-transparent text-gray-500 hover:text-[#111111]"
              }`}
            >
              {it.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
