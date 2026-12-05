import { ReactNode } from "react"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

// Small building blocks so every post shares the same typography as the
// existing policy pages (no new visual language).

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-semibold text-gray-900 mb-4">{title}</h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  )
}

export function P({ children }: { children: ReactNode }) {
  return <p>{children}</p>
}

export function L({ href, children }: { href: string; children: ReactNode }) {
  return (
    <LocalizedClientLink href={href} className="underline underline-offset-4 hover:text-gray-900">
      {children}
    </LocalizedClientLink>
  )
}

export function UL({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc pl-6 flex flex-col gap-2">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  )
}

export type FaqItem = { q: string; a: string }

export function Faq({ items }: { items: FaqItem[] }) {
  return (
    <section>
      <h2 className="text-2xl font-semibold text-gray-900 mb-4">Quick answers</h2>
      <div className="flex flex-col gap-6">
        {items.map((f) => (
          <div key={f.q}>
            <h3 className="font-semibold text-gray-900 mb-1">{f.q}</h3>
            <p>{f.a}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
