import { test as base, expect, Page, Request, firefox, devices } from "@playwright/test"
import { cpSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

// Analytics hosts are blocked in every read-only spec so QA browsing never
// reaches Meta/GA4 real data. Analytics specs opt out with { analytics: true }.
const ANALYTICS = /(connect\.facebook\.net|facebook\.com\/tr|google-analytics\.com|googletagmanager\.com|analytics\.google\.com)/

export type Issues = {
  console: string[]
  failed: string[] // 4xx/5xx or network failures on first-party hosts
}

// Known third-party noise that is not ours to fix.
const IGNORE_CONSOLE = [/^Failed to load resource/i, /Report[- ]Only/i, /Cookie “_fbp” has been rejected/i, /images\.unsplash\.com/i, /Download the React DevTools/i, /\[Fast Refresh\]/i, /Content Security Policy.*report-only/i, /net::ERR_BLOCKED_BY_CLIENT/i, /ERR_TUNNEL_CONNECTION_FAILED/i, /Failed to load resource.*(facebook|google)/i]
const FIRST_PARTY = /https:\/\/(cardle\.lk|api\.cardle\.lk|media\.cardle\.lk)/

export const test = base.extend<{ issues: Issues; analytics: boolean }>({
  analytics: [false, { option: true }],
  // QA sandbox only: its egress proxy 404s browser requests for Next chunk paths
  // containing "[countryCode]" / "(main)". Re-fetch those through Playwright's own
  // network stack. Live users are unaffected (verified with curl from the VPS).
  // QA sandbox only: Firefox needs a profile that trusts the sandbox proxy CA
  // (FF_PROFILE, built with certutil). TLS verification stays on.
  context: async ({ context, browserName }, use) => {
    let tmp: string | undefined
    if (browserName === "firefox" && process.env.FF_PROFILE) {
      tmp = mkdtempSync(join(tmpdir(), "ffp-"))
      cpSync(process.env.FF_PROFILE, tmp, { recursive: true })
      const { defaultBrowserType, ...ff } = devices["Desktop Firefox"] as any
      context = await firefox.launchPersistentContext(tmp, { ...ff, baseURL: process.env.BASE_URL || "https://cardle.lk", locale: "en-LK", timezoneId: "Asia/Colombo" })
    }
    await context.route(/https:\/\/cardle\.lk\/_next\/.*(%5B|\[|\()/, async (route) => {
      try { const r = await route.fetch(); await route.fulfill({ response: r }) } catch { await route.continue() }
    })
    await use(context)
    if (tmp) { await context.close(); rmSync(tmp, { recursive: true, force: true }) }
  },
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
  await page.goto(`/lk/products/${handle}`, { waitUntil: "load" })
  const add = page.getByTestId("add-product-button").first()
  // Options are flat option-buttons (no group wrapper). Try enabled ones until "Add" enables.
  const opts = page.locator("[data-testid=option-button]:not([disabled])")
  const n = await opts.count()
  for (let i = 0; i < n && !(await add.isEnabled()); i++) {
    await opts.nth(i).click()
    await page.waitForTimeout(400)
  }
  await expect(add, `${handle}: add button enabled`).toBeEnabled()
  const badge = page.getByTestId("nav-cart-link").first()
  const count = async () => Number(((await badge.textContent().catch(() => "")) || "").replace(/\D/g, "") || 0)
  for (let i = 0; i < qty; i++) {
    const before = await count()
    await add.click()
    // Wait for the server action to land (badge count increases), max 20s.
    await expect.poll(count, { timeout: 20000, message: `${handle}: cart badge did not increase` }).toBeGreaterThan(before)
    // Free-third / add-on dialogs can appear; skip them so the flow stays plain.
    const skip = page.getByTestId("free-third-skip")
    if (await skip.isVisible().catch(() => false)) await skip.click()
    await page.keyboard.press("Escape").catch(() => {})
  }
}

export function attachIssues(testInfo: any, issues: Issues) {
  testInfo.annotations.push({ type: "console", description: JSON.stringify(issues.console) })
  testInfo.annotations.push({ type: "network", description: JSON.stringify(issues.failed) })
}
