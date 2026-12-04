import { test as base, expect, Page, Request } from "@playwright/test"

// Analytics hosts are blocked in every read-only spec so QA browsing never
// reaches Meta/GA4 real data. Analytics specs opt out with { analytics: true }.
const ANALYTICS = /(connect\.facebook\.net|facebook\.com\/tr|google-analytics\.com|googletagmanager\.com|analytics\.google\.com)/

export type Issues = {
  console: string[]
  failed: string[] // 4xx/5xx or network failures on first-party hosts
}

// Known third-party noise that is not ours to fix.
const IGNORE_CONSOLE = [/Download the React DevTools/i, /\[Fast Refresh\]/i, /Content Security Policy.*report-only/i, /net::ERR_BLOCKED_BY_CLIENT/i, /Failed to load resource.*(facebook|google)/i]
const FIRST_PARTY = /https:\/\/(cardle\.lk|api\.cardle\.lk|media\.cardle\.lk)/

export const test = base.extend<{ issues: Issues; analytics: boolean }>({
  analytics: [false, { option: true }],
  issues: async ({ page, analytics }, use) => {
    const issues: Issues = { console: [], failed: [] }
    if (!analytics) await page.route(ANALYTICS, (r) => r.abort("blockedbyclient"))
    page.on("console", (m) => {
      if (m.type() !== "error") return
      const t = m.text()
      if (IGNORE_CONSOLE.some((r) => r.test(t))) return
      issues.console.push(t.slice(0, 300))
    })
    page.on("pageerror", (e) => issues.console.push("pageerror: " + String(e.message).slice(0, 300)))
    page.on("response", (r) => {
      const u = r.url()
      if (FIRST_PARTY.test(u) && r.status() >= 400) issues.failed.push(`${r.status()} ${u}`)
    })
    page.on("requestfailed", (r: Request) => {
      const u = r.url()
      const why = r.failure()?.errorText || ""
      if (FIRST_PARTY.test(u) && !/aborted|blockedbyclient/i.test(why)) issues.failed.push(`FAILED ${why} ${u}`)
    })
    await use(issues)
  },
})

export { expect }

export const PRODUCTS = [
  "horizon-tote", "essential-tote", "journey-tote", "heritage-tote", "artisan-canvas-tote",
  "sierra-tote", "dune-tote", "cardle-cloud", "cardle-voyage", "cardle-signature",
  "anchor-tote", "venture-tote", "cardle-apex", "ridge-tote", "cardle-shift",
]

export const KEY_PAGES = [
  "/lk", "/lk/store", "/lk/about", "/lk/contact", "/lk/faq", "/lk/shipping", "/lk/returns",
  "/lk/refunds", "/lk/privacy", "/lk/terms", "/lk/categories/tote-bags",
  "/lk/collections/featured", "/lk/collections/new-arrivals", "/lk/products/horizon-tote",
]

/** Parse "LKR 4,500" / "Rs 4,500.00" / "රු4,500" style text into a number. */
export function money(text: string | null | undefined): number {
  const m = String(text ?? "").replace(/,/g, "").match(/-?\d+(\.\d+)?/)
  return m ? Number(m[0]) : NaN
}

/** Opens a PDP, picks the first in-stock option of each option group, adds to cart. */
export async function addFirstAvailable(page: Page, handle: string, qty = 1) {
  await page.goto(`/lk/products/${handle}`)
  const groups = page.getByTestId("product-options")
  const n = await groups.count()
  for (let i = 0; i < n; i++) {
    const opt = groups.nth(i).getByTestId("option-button").filter({ hasNot: page.locator("[disabled]") })
    if (await opt.count()) await opt.first().click()
  }
  const add = page.getByTestId("add-product-button").first()
  await expect(add).toBeEnabled()
  for (let i = 0; i < qty; i++) {
    await add.click()
    // Free-third / add-on dialogs can appear; skip them so the flow stays plain.
    const skip = page.getByTestId("free-third-skip")
    if (await skip.isVisible().catch(() => false)) await skip.click()
    await page.waitForTimeout(800)
  }
}

export function attachIssues(testInfo: any, issues: Issues) {
  testInfo.annotations.push({ type: "console", description: JSON.stringify(issues.console) })
  testInfo.annotations.push({ type: "network", description: JSON.stringify(issues.failed) })
}
