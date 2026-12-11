import type { TeCity } from "@lib/data/te-cities"

// "Colombo 05" and "colombo 5" should be the same search.
export function normCity(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b0+(\d)/g, "$1")
    .trim()
}

function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j], cur[j - 1], prev[j - 1])
    }
    prev = cur
  }
  return prev[b.length]
}

export type CityHit = { city: TeCity; via?: string }

type Indexed = { city: TeCity; name: string; words: string[]; compact: string; aliases: { raw: string; norm: string }[] }

export function indexCities(cities: TeCity[]): Indexed[] {
  return cities.map((c) => {
    const name = normCity(c.n)
    return {
      city: c,
      name,
      words: name.split(" "),
      compact: name.replace(/ /g, ""),
      aliases: (c.a ?? []).map((raw) => ({ raw, norm: normCity(raw) })),
    }
  })
}

/**
 * Ranked search: name prefix, then any word prefix, then neighbourhood
 * aliases ("Havelock" -> Colombo 05), then anywhere in the name, then small
 * typos ("Kurunagala").
 */
export function searchCities(index: Indexed[], query: string, limit = 8): CityHit[] {
  const q = normCity(query)
  if (!q) return []
  const qc = q.replace(/ /g, "")
  const scored: { hit: CityHit; score: number }[] = []
  for (const it of index) {
    let score = -1
    let via: string | undefined
    if (it.name === q) score = 0
    else if (it.name.startsWith(q)) score = 1
    else if (it.words.some((w) => w.startsWith(q))) score = 2
    else {
      const al = it.aliases.find((a) => a.norm.startsWith(q) || a.norm.split(" ").some((w) => w.startsWith(q)))
      if (al) {
        score = 3
        via = al.raw
      } else if (it.compact.includes(qc)) score = 4
      else if (q.length >= 4) {
        const max = q.length >= 7 ? 2 : 1
        const d = Math.min(...it.words.map((w) => lev(w, q)), lev(it.compact, qc))
        if (d <= max) score = 5 + d
        else {
          for (const a of it.aliases) {
            if (lev(a.norm.replace(/ /g, ""), qc) <= max || a.norm.split(" ").some((w) => lev(w, q) <= max)) {
              score = 7
              via = a.raw
              break
            }
          }
        }
      }
    }
    if (score >= 0) scored.push({ hit: { city: it.city, via }, score })
  }
  // Typo matches only when nothing matched properly.
  if (scored.some((x) => x.score <= 4)) {
    for (let k = scored.length - 1; k >= 0; k--) if (scored[k].score > 4) scored.splice(k, 1)
  }
  scored.sort((a, b) => a.score - b.score || a.hit.city.n.length - b.hit.city.n.length || a.hit.city.n.localeCompare(b.hit.city.n))
  return scored.slice(0, limit).map((s) => s.hit)
}

/**
 * The city the text can only mean: it is exactly a city's name and no other
 * city name starts with it ("panadura" -> Panadura, but not "colombo 1",
 * which could still become Colombo 10-15). Safe to pick while typing, and
 * catches browser autofill, which never leaves the field.
 */
export function certainCity(index: Indexed[], text: string): TeCity | null {
  const q = normCity(text)
  if (q.length < 3) return null
  const starts = index.filter((it) => it.name.startsWith(q))
  return starts.length === 1 && starts[0].name === q ? starts[0].city : null
}

/** The only city whose name starts with the text ("kurunegala" -> Kurunegala Town). */
export function onlyPrefixCity(index: Indexed[], text: string): TeCity | null {
  const q = normCity(text)
  if (q.length < 3) return null
  const starts = index.filter((it) => it.name.startsWith(q))
  return starts.length === 1 ? starts[0].city : null
}

/** The city a saved/typed name points to, when it is unambiguous. */
export function exactCity(index: Indexed[], text: string): TeCity | null {
  const q = normCity(text)
  if (!q) return null
  const hit = index.find((it) => it.name === q)
  return hit ? hit.city : null
}
