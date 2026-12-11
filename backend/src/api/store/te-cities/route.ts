import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { TE_CITIES_MODULE } from "../../../modules/te-cities"
import { TE_CITY_ALIASES } from "../../../modules/te-cities/aliases"

/**
 * GET /store/te-cities -> every delivery city, from our own table (never live
 * from Trans Express). Compact keys keep the ~2,800-row payload small:
 * i = Trans Express city id, n = name, a = also-known-as areas.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const svc = req.scope.resolve(TE_CITIES_MODULE) as any
  const rows = await svc.listTeCities(
    { is_active: true },
    { select: ["te_id", "name"], order: { name: "ASC" }, take: 10000 }
  )
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400")
  res.json({
    cities: rows.map((r: any) => {
      const a = TE_CITY_ALIASES[r.te_id]
      return a ? { i: r.te_id, n: r.name, a } : { i: r.te_id, n: r.name }
    }),
  })
}
