import { test, expect, money, attachIssues } from "./fixtures"

test("store lists products with prices", async ({ page, issues }, testInfo) => {
  await page.goto("/lk/store", { waitUntil: "networkidle" })
  const list = page.getByTestId("products-list")
  await expect(list).toBeVisible()
  const cards = list.locator("li")
  expect(await cards.count()).toBeGreaterThan(0)
  const prices = await list.getByTestId("price").allTextContents()
  testInfo.annotations.push({ type: "prices", description: prices.slice(0, 20).join(" | ") })
  expect(prices.length).toBeGreaterThan(0)
  for (const p of prices) expect.soft(money(p), `price "${p}" numeric`).toBeGreaterThan(0)
  attachIssues(testInfo, issues)
  expect.soft(issues.console).toEqual([])
})

for (const [sort, dir] of [["price_asc", 1], ["price_desc", -1]] as const) {
  test(`store sort ${sort}`, async ({ page }) => {
    await page.goto(`/lk/store?sortBy=${sort}`, { waitUntil: "networkidle" })
    const prices = (await page.getByTestId("products-list").getByTestId("price").allTextContents()).map(money).filter((n) => !isNaN(n))
    expect(prices.length).toBeGreaterThan(1)
    const sorted = [...prices].sort((a, b) => dir * (a - b))
    expect(prices).toEqual(sorted)
  })
}

test("category and collection pages render products", async ({ page }) => {
  for (const p of ["/lk/categories/tote-bags", "/lk/collections/featured", "/lk/collections/new-arrivals"]) {
    await page.goto(p, { waitUntil: "networkidle" })
    const items = page.getByTestId("products-list").locator("li")
    expect.soft(await items.count(), `${p} has products`).toBeGreaterThan(0)
  }
})

test("empty collection shows an empty state, not a blank page", async ({ page }, testInfo) => {
  const res = await page.goto("/lk/collections/uncategorized", { waitUntil: "networkidle" })
  const count = await page.getByTestId("products-list").locator("li").count().catch(() => 0)
  const empty = await page.getByTestId("empty-products").isVisible().catch(() => false)
  testInfo.annotations.push({ type: "uncategorized", description: JSON.stringify({ status: res?.status(), count, empty }) })
  expect(count > 0 || empty, "products or an empty state").toBe(true)
})

test("pagination works when present", async ({ page }, testInfo) => {
  await page.goto("/lk/store", { waitUntil: "networkidle" })
  const pag = page.getByTestId("product-pagination")
  if (!(await pag.isVisible().catch(() => false))) {
    testInfo.annotations.push({ type: "note", description: "no pagination (infinite grid or single page)" })
    return
  }
  const first = await page.getByTestId("products-list").locator("li").first().textContent()
  await pag.getByRole("button", { name: "2" }).click()
  await page.waitForLoadState("networkidle")
  const second = await page.getByTestId("products-list").locator("li").first().textContent()
  expect(second).not.toEqual(first)
})

test.describe("search", () => {
  test("results for a real term", async ({ page }, testInfo) => {
    await page.goto("/lk/results/tote", { waitUntil: "networkidle" })
    const n = await page.locator("[data-testid=products-list] li, [data-testid=search-result]").count()
    testInfo.annotations.push({ type: "results", description: String(n) })
    expect(n).toBeGreaterThan(0)
  })
  test("no results state", async ({ page }) => {
    await page.goto("/lk/results/zzzqqqnotaproduct", { waitUntil: "networkidle" })
    const n = await page.locator("[data-testid=products-list] li, [data-testid=search-result]").count()
    expect(n).toBe(0)
    await expect(page.locator("body")).toContainText(/no (products|results)|couldn.t find|nothing/i)
  })
  for (const q of ["<script>alert(1)</script>", "%27%22%3E", "tote & bag", "ටෝට්"]) {
    test(`special chars do not break: ${q}`, async ({ page, issues }) => {
      const res = await page.goto(`/lk/results/${encodeURIComponent(q)}`, { waitUntil: "networkidle" })
      expect(res?.status()).toBeLessThan(500)
      let dialog = false
      page.on("dialog", (d) => { dialog = true; d.dismiss() })
      await page.waitForTimeout(500)
      expect(dialog, "no script execution").toBe(false)
      expect.soft(issues.console.filter((c) => /pageerror/.test(c))).toEqual([])
    })
  }
})
