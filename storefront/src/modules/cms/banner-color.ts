import type { CSSProperties } from "react"

/**
 * Banner text colours. Desktop/tablet use `color`; phones (< 768px) use
 * `mobileColor`, falling back to `color`. Each element keeps its built-in
 * Tailwind colour (`fallback`) wherever no colour is set.
 */
export function bannerColorVars(color?: string | null, mobileColor?: string | null): CSSProperties | undefined {
  const c = color || undefined
  const m = mobileColor || c
  if (!c && !m) return undefined
  return { ["--bt" as any]: c, ["--btm" as any]: m } as CSSProperties
}

// Written out in full so Tailwind generates them (it cannot see built class names).
const MD_FALLBACK: Record<string, string> = {
  "text-white": "md:text-white",
  "text-white/90": "md:text-white/90",
  "text-black": "md:text-black",
  "text-gray-900": "md:text-gray-900",
  "text-gray-700": "md:text-gray-700",
}

export function bannerColorClass(fallback: string, color?: string | null, mobileColor?: string | null): string {
  const c = color || undefined
  const m = mobileColor || c
  const mobile = m ? "[color:var(--btm)]" : fallback
  const desktop = c ? "md:[color:var(--bt)]" : m ? MD_FALLBACK[fallback] ?? "" : ""
  return `${mobile} ${desktop}`.trim()
}
