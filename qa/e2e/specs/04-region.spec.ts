import { test, expect } from "./fixtures"

// Records how routing behaves per country. The middleware reads x-vercel-ip-country
// (not cf-ipcountry), so behind Cloudflare every visitor falls back to /lk.
const cases: [string, Record<string, string>][] = [
  ["LK", { "cf-ipcountry": "LK" }],
  ["GB", { "cf-ipcountry": "GB" }],
  ["US", { "cf-ipcountry": "US" }],
  ["AU", { "cf-ipcountry": "AU" }],
  ["unknown", { "cf-ipcountry": "XX" }],
]

for (const [name, headers] of cases) {
  test(`root redirect for ${name}`, async ({ request }, testInfo) => {
    const r = await request.get("/", { headers, maxRedirects: 0 })
    const loc = r.headers()["location"] || ""
    testInfo.annotations.push({ type: "redirect", description: `${r.status()} -> ${loc}` })
    expect([301, 302, 307, 308]).toContain(r.status())
    expect(loc).toMatch(/\/lk(\/|$)/)
  })
}

for (const cc of ["gb", "us", "au", "xx"]) {
  test(`/${cc} falls back cleanly`, async ({ request }, testInfo) => {
    const r = await request.get(`/${cc}/store`, { maxRedirects: 0 })
    testInfo.annotations.push({ type: "fallback", description: `${r.status()} -> ${r.headers()["location"] || ""}` })
    expect(r.status()).toBeLessThan(500)
  })
}

test("LK prices are LKR", async ({ page }) => {
  await page.goto("/lk/store", { waitUntil: "load" })
  const p = (await page.getByTestId("products-list").locator("li").first().textContent()) || ""
  expect(p).toMatch(/LKR|Rs|රු/i)
})
