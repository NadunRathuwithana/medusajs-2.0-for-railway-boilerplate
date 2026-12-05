// Product objects are serialised into every page's HTML (RSC payload) when
// passed to client components. Medusa returns created_at/updated_at/deleted_at
// and `metadata: null` on every nested image, variant, option value and price,
// none of which the storefront reads. Dropping them cut the home page HTML by
// roughly a fifth. The product's own top-level fields are kept untouched
// (created_at is used for "newest" sorting).
const NESTED_DROP = new Set(["created_at", "updated_at", "deleted_at"])

function walk(value: any, depth: number): void {
  if (!value || typeof value !== "object") return
  if (Array.isArray(value)) {
    for (const v of value) walk(v, depth)
    return
  }
  for (const key of Object.keys(value)) {
    const v = value[key]
    if (depth > 0 && NESTED_DROP.has(key)) {
      delete value[key]
    } else if (key === "metadata" && v === null) {
      delete value[key]
    } else if (v && typeof v === "object") {
      walk(v, depth + 1)
    }
  }
}

export function slimProducts<T>(products: T[]): T[] {
  for (const p of products) walk(p, 0)
  return products
}

export function slimProduct<T>(product: T): T {
  walk(product, 0)
  return product
}
