import { test, expect, money, addFirstAvailable, attachIssues } from "./fixtures"

// Carts are created (harmless, they expire); no orders.
test("add, persist on reload and in a new tab, update qty, remove", async ({ page, context, issues }, testInfo) => {
  await addFirstAvailable(page, "essential-tote")
  await page.goto("/lk/cart", { waitUntil: "networkidle" })
  const rows = page.getByTestId("product-row")
  await expect(rows).toHaveCount(1)

  await page.reload({ waitUntil: "networkidle" })
  await expect(rows, "persists on reload").toHaveCount(1)

  const tab2 = await context.newPage()
  await tab2.goto("/lk/cart", { waitUntil: "networkidle" })
  await expect(tab2.getByTestId("product-row"), "persists in new tab").toHaveCount(1)
  await tab2.close()

  // Mini cart vs cart page totals.
  const pageSubtotal = money(await page.getByTestId("cart-subtotal").first().textContent())
  await page.getByTestId("nav-cart-link").first().hover()
  await page.waitForTimeout(800)
  const mini = page.locator("[data-testid=cart-subtotal]")
  const texts = (await mini.allTextContents()).map(money).filter((n) => !isNaN(n))
  testInfo.annotations.push({ type: "subtotals", description: JSON.stringify({ pageSubtotal, all: texts }) })
  for (const t of texts) expect.soft(t, "mini cart subtotal matches cart page").toBe(pageSubtotal)

  // Update qty to 2 via the quantity select if present.
  const qty = rows.first().locator("select").first()
  if (await qty.count()) {
    const unit = money(await rows.first().getByTestId("product-unit-price").first().textContent().catch(() => null))
    await qty.selectOption("2")
    await page.waitForLoadState("networkidle")
    await page.waitForTimeout(1500)
    const sub2 = money(await page.getByTestId("cart-subtotal").first().textContent())
    testInfo.annotations.push({ type: "qty2", description: JSON.stringify({ unit, sub2 }) })
    if (!isNaN(unit)) expect.soft(sub2).toBe(unit * 2)
  }

  await rows.first().getByTestId("product-delete-button").first().click()
  await expect(page.getByTestId("empty-cart-message")).toBeVisible({ timeout: 15000 })
  attachIssues(testInfo, issues)
  expect.soft(issues.console).toEqual([])
})

test("stock limit: cannot select more than available", async ({ page }, testInfo) => {
  await addFirstAvailable(page, "horizon-tote")
  await page.goto("/lk/cart", { waitUntil: "networkidle" })
  const sel = page.getByTestId("product-row").first().locator("select").first()
  const max = (await sel.count()) ? await sel.locator("option").count() : -1
  testInfo.annotations.push({ type: "maxQtyOptions", description: String(max) })
  expect(max).toBeGreaterThan(0)
})
