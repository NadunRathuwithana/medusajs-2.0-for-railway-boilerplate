import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { TE_CITIES_MODULE } from "../../../../modules/te-cities"
import { cleanCityList, type RawCity } from "../../../../modules/te-cities/clean"

/**
 * POST /admin/te-cities/sync  (admin only)
 * Body: { cities: [{ id, text }, ...] } as returned by Trans Express GET /api/cities.
 * If no body is sent and TRANSEXPRESS_API_KEY is set, fetches the list itself.
 * Cleans the list, adds new cities, renames changed ones, and hides cities
 * Trans Express no longer lists. Checkout always reads our table, never Trans
 * Express directly.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  let raw: RawCity[] | undefined = (req.body as any)?.cities
  if (!Array.isArray(raw)) {
    const key = process.env.TRANSEXPRESS_API_KEY
    if (!key) return res.status(400).json({ message: "Send { cities } or set TRANSEXPRESS_API_KEY" })
    const r = await fetch("https://portal.transexpress.lk/api/cities", {
      headers: { authorization: `Bearer ${key}`, accept: "application/json" },
    })
    if (!r.ok) return res.status(502).json({ message: `Trans Express returned ${r.status}` })
    const j: any = await r.json()
    raw = Array.isArray(j) ? j : j?.data
  }
  if (!Array.isArray(raw) || raw.length < 100) {
    return res.status(400).json({ message: "City list looks empty or incomplete; nothing changed" })
  }

  const clean = cleanCityList(raw)
  const svc = req.scope.resolve(TE_CITIES_MODULE) as any
  const existing: any[] = await svc.listTeCities({}, { take: 20000 })
  const byTeId = new Map(existing.map((c) => [c.te_id, c]))
  const keep = new Set(clean.map((c) => c.te_id))

  const toCreate = clean.filter((c) => !byTeId.has(c.te_id)).map((c) => ({ ...c, is_active: true }))
  const toUpdate = clean
    .filter((c) => {
      const e = byTeId.get(c.te_id)
      return e && (e.name !== c.name || !e.is_active)
    })
    .map((c) => ({ id: byTeId.get(c.te_id).id, name: c.name, is_active: true }))
  const toHide = existing.filter((e) => e.is_active && !keep.has(e.te_id)).map((e) => ({ id: e.id, is_active: false }))

  if (toCreate.length) await svc.createTeCities(toCreate)
  if (toUpdate.length || toHide.length) await svc.updateTeCities([...toUpdate, ...toHide])

  res.json({ raw: raw.length, clean: clean.length, created: toCreate.length, updated: toUpdate.length, hidden: toHide.length })
}
