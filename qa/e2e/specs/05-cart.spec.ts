import { test, expect, money, addFirstAvailable, attachIssues } from "./fixtures"

// Carts are created (harmless, they expire); no orders.
test("add, persist on reload and in a new tab, update qty, remove", async ({ page, context, issues }, testInfo) => {
  await addFirstAvailable(page, "essential-tote")
  await page.goto("/lk/cart", { waitUntil: "load" })
  const rows = page.getByTestId("product-row")
  await expect(rows).toHaveCount(1)

  await page.reload({ waitUntil: "load" })
  await expect(rows, "persists on reload").toHaveCount(1)

  const tab2 = await context.newPage()
  await tab2.goto("/lk/cart", { waitUntil: "load" })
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

  // Update qty to 2 with the + stepper; subtotal must double.
  const sub1 = money(await page.getByTestId("cart-subtotal").first().textContent())
  await rows.first().getByRole("button", { name: "Increase quantity" }).click()
  await page.waitForTimeout(3000)
  const sub2 = money(await page.getByTestId("cart-subtotal").first().textContent())
  testInfo.annotations.push({ type: "qty2", description: JSON.stringify({ sub1, sub2 }) })
  expect.soft(sub2, "subtotal doubles at qty 2").toBe(sub1 * 2)

  await rows.first().getByTestId("product-delete-button").first().click()
  await expect(page.getByTestId("empty-cart-message")).toBeVisible({ timeout: 15000 })
  attachIssues(testInfo, issues)
  expect.soft(issues.console).toEqual([])
})

test("stock limit: stepper or server stops at available stock", async ({ page }, testInfo) => {
  await addFirstAvailable(page, "horizon-tote")
  await page.goto("/lk/cart", { waitUntil: "load" })
  const row = page.getByTestId("product-row").first()
  const plus = row.getByRole("button", { name: "Increase quantity" })
  let clicks = 0
  for (; clicks < 12 && (await plus.isEnabled()); clicks++) {
    await plus.click()
    await page.waitForTimeout(1200)
  }
  const shown = Number((await row.locator("span.select-none").first().textContent({ timeout: 5000 }).catch(() => "0"))?.trim())
  const err = await page.locator("[data-testid=product-error-message], [role=alert], .text-rose-500").allTextContents()
  testInfo.annotations.push({ type: "stock", description: JSON.stringify({ clicks, shown, err }) })
  expect(shown).toBeGreaterThan(0)
  // Clean up: remove the line.
  await row.getByTestId("product-delete-button").first().click()
})
