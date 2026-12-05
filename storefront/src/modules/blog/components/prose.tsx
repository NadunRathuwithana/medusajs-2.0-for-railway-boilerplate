import { ReactNode } from "react"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

// Reading typography for blog posts, in the site's own language: near-black
// #111111, tight bold headings, small tracked uppercase labels, rounded-3xl.

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14 first:mt-0">
      <h2
        id={slugify(title)}
        className="scroll-mt-28 text-[26px] md:text-[30px] leading-tight font-bold tracking-tight text-[#111111] mb-5"
      >
        {title}
      </h2>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  )
}

export function P({ children }: { children: ReactNode }) {
  return <p>{children}</p>
}

export function L({ href, children }: { href: string; children: ReactNode }) {
  return (
    <LocalizedClientLink
      href={href}
      className="font-medium text-[#111111] underline decoration-gray-300 decoration-2 underline-offset-4 hover:decoration-[#111111] transition-colors"
    >
      {children}
    </LocalizedClientLink>
  )
}

export function UL({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((it, i) => (
        <li key={i} className="relative pl-7">
          <span aria-hidden className="absolute left-0 top-[0.7em] h-1.5 w-1.5 rounded-full bg-[#111111]" />
          {it}
        </li>
      ))}
    </ul>
  )
}

/** Numbered steps, for "how to" sections. */
export function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="flex flex-col gap-4">
      {items.map((it, i) => (
        <li key={i} className="flex gap-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-sm font-bold text-white">
            {i + 1}
          </span>
          <div className="pt-0.5">{it}</div>
        </li>
      ))}
    </ol>
  )
}

/** A highlighted tip or rule of thumb. */
export function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <aside className="rounded-3xl bg-[#F5F3EF] px-6 py-5 md:px-8 md:py-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-600 mb-2">{title}</p>
      <div className="text-[#111111]">{children}</div>
    </aside>
  )
}

/** Side-by-side comparison of two options. */
export function Compare({
  left,
  right,
}: {
  left: { title: string; points: string[] }
  right: { title: string; points: string[] }
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {[left, right].map((c, i) => (
        <div
          key={c.title}
          className={
            i === 0
              ? "rounded-3xl bg-[#111111] text-white p-6 md:p-7"
              : "rounded-3xl border border-gray-200 bg-white p-6 md:p-7"
          }
        >
          <p className={`text-lg font-bold tracking-tight mb-4 ${i === 0 ? "text-white" : "text-[#111111]"}`}>
            {c.title}
          </p>
          <ul className="flex flex-col gap-2.5 text-[15px] leading-relaxed">
            {c.points.map((pt) => (
              <li key={pt} className={`relative pl-5 ${i === 0 ? "text-gray-300" : "text-gray-600"}`}>
                <span aria-hidden className={`absolute left-0 top-[0.65em] h-1 w-1 rounded-full ${i === 0 ? "bg-white" : "bg-[#111111]"}`} />
                {pt}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

export type FaqItem = { q: string; a: string }

export function Faq({ items }: { items: FaqItem[] }) {
  return (
    <section className="mt-16">
      <h2
        id="quick-answers"
        className="scroll-mt-28 text-[26px] md:text-[30px] leading-tight font-bold tracking-tight text-[#111111] mb-5"
      >
        Quick answers
      </h2>
      <div className="divide-y divide-gray-200 border-y border-gray-200">
        {items.map((f, i) => (
          <details key={f.q} className="group py-5" open={i === 0}>
            <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-[17px] font-semibold text-[#111111] [&::-webkit-details-marker]:hidden">
              <h3 className="font-semibold">{f.q}</h3>
              <span
                aria-hidden
                className="relative mt-1.5 h-3.5 w-3.5 shrink-0 before:absolute before:left-0 before:top-1/2 before:h-[2px] before:w-full before:-translate-y-1/2 before:bg-[#111111] after:absolute after:left-1/2 after:top-0 after:h-full after:w-[2px] after:-translate-x-1/2 after:bg-[#111111] after:transition-transform group-open:after:scale-y-0"
              />
            </summary>
            <p className="mt-3 pr-10 text-gray-600 leading-relaxed">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
