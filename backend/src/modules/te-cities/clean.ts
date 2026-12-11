// Cleans the raw Trans Express city list (GET /api/cities) into something fit
// for a customer-facing picker: consistent casing and spacing, internal route
// and test entries removed, near-duplicate spellings merged. Trans Express
// city ids are kept untouched, because the id is what bookings need.

export type RawCity = { id: number; text: string }
export type CleanCity = { te_id: number; name: string }

// Internal Trans Express entries that are not delivery places.
const DROP_PATTERNS = [
  /^return\b/i,
  /^head office/i,
  /^test$/i,
  /genzo/i,
  /exchange department/i,
  /^(kbc|ply|rcm|trtr|anu|d\d)$/i,
  /^c{3,}$/i,
]

// Ids replaced by a better spelled entry with its own id (e.g. "colombo 09"
// next to "Colombo 09 (Dematagoda)").
const DROP_IDS = new Set([3039])

const RENAME: Record<number, string> = { 996: "Kankesanthurai (KKS)", 567: "Ridiyagama (Ruhunu)" }

const ACRONYMS = new Set(["idh", "ftz", "kks", "wp"])

function titleWord(w: string): string {
  if (!w) return w
  const close = w.endsWith(")") ? ")" : ""
  if (close) return titleWord(w.slice(0, -1)) + close
  const lower = w.toLowerCase()
  if (ACRONYMS.has(lower)) return lower.toUpperCase()
  // Keep ordinals and numbers as they are ("1st", "09").
  if (/^\d/.test(lower)) return lower
  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

export function cleanCityName(text: string): string {
  let s = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.,]+$/, "") // trailing dots/commas
    .replace(/\[/g, "(")
    .replace(/\]/g, ")")
    .replace(/\s*,\s*/g, ", ") // "Detawa,narammala" -> "Detawa, Narammala"
    .replace(/\s*-\s*/g, "-") // "Ja - Ela" -> "Ja-Ela"
    .replace(/\s*\(\s*/g, " (") // "x( y" / "x (  y" -> "x (y"
    .replace(/\s*\)\s*/g, ") ")
    .replace(/\s+/g, " ")
    .trim()
  // Title-case each word, including after "-" and "(".
  s = s
    .split(" ")
    .map((word) =>
      word
        .split("-")
        .map((part) => (part.startsWith("(") ? "(" + titleWord(part.slice(1)) : titleWord(part)))
        .join("-")
    )
    .join(" ")
  return s
}

/** Key used to spot the same place spelled two ways ("Pita Kotte" / "pitakotte"). */
export function cityKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "")
}

export function cleanCityList(raw: RawCity[]): CleanCity[] {
  const byKey = new Map<string, CleanCity>()
  // When two entries are the same place, keep the one Trans Express typed
  // properly (mixed case) and then the oldest id.
  const sloppy = (t: string) => (t === t.toLowerCase() || t === t.toUpperCase() ? 1 : 0)
  const sorted = [...raw].sort((a, b) => sloppy(String(a.text)) - sloppy(String(b.text)) || a.id - b.id)
  for (const c of sorted) {
    if (!c || typeof c.id !== "number" || !c.text) continue
    if (DROP_IDS.has(c.id)) continue
    if (DROP_PATTERNS.some((re) => re.test(String(c.text).trim()))) continue
    const name = RENAME[c.id] ?? cleanCityName(c.text)
    if (!name) continue
    const key = cityKey(name)
    if (!byKey.has(key)) byKey.set(key, { te_id: c.id, name })
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name))
}
