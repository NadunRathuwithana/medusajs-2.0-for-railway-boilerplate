"use server"

import { sdk } from "@lib/config"
import { withRetry, nextFetchOptions } from "@lib/util/with-retry"

/** i = Trans Express city id, n = name, a = also-known-as areas (e.g. Havelock City). */
export type TeCity = { i: number; n: string; a?: string[] }

/**
 * Delivery cities for the checkout picker, from our backend's own table
 * (never live from Trans Express). Cached for a day on the storefront server.
 */
export async function getTeCities(): Promise<TeCity[]> {
  try {
    const { cities } = await withRetry(
      () =>
        sdk.client.fetch<{ cities: TeCity[] }>("/store/te-cities", {
          method: "GET",
          headers: nextFetchOptions(["te-cities"], 86400) as any,
        }),
      { retries: 1, timeoutMs: 6000 }
    )
    return cities ?? []
  } catch {
    return []
  }
}
