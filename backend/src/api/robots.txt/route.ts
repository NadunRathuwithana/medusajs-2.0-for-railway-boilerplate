import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

/**
 * robots.txt for the API host (api.cardle.lk / api-dev.cardle.lk).
 * Nothing here should be indexed, the admin (/app) included. The product
 * feeds stay fetchable: Google Merchant Center's scheduled fetch obeys
 * robots.txt.
 */
export const GET = async (_req: MedusaRequest, res: MedusaResponse) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8")
  res.setHeader("Cache-Control", "public, max-age=86400")
  res.status(200).send("User-agent: *\nAllow: /feed/\nDisallow: /\n")
}
