import { test, expect, PRODUCTS, money, attachIssues } from "./fixtures"

for (const handle of PRODUCTS) {
  test(`PDP ${handle}: price, stock state, add button`, async ({ page, issues }, testInfo) => {
    const res = await page.goto(`/lk/products/${handle}`, { waitUntil: "networkidle" })
    expect(res?.status()).toBe(200)
    await expect(page.getByTestId("product-title").first()).toBeVisible()

    // Pick first enabled option in each group (if any).
    const groups = page.getByTestId("product-options")
    for (let i = 0; i < (await groups.count()); i++) {
      const enabled = groups.nth(i).locator('[data-testid=option-button]:not([disabled])')
      if (await enabled.count()) await enabled.first().click()
    }
    const priceText = await page.getByTestId("product-price").first().textContent().catch(() => null)
    const add = page.getByTestId("add-product-button").first()
    const label = (await add.textContent())?.trim()
    const enabled = await add.isEnabled()
    testInfo.annotations.push({ type: "pdp", description: JSON.stringify({ priceText, label, enabled }) })

    if (/out of stock/i.test(label || "")) expect(enabled, "out-of-stock blocks add").toBe(false)
    else {
      expect.soft(money(priceText), "price shown").toBeGreaterThan(0)
      expect.soft(enabled, `add enabled (label: ${label})`).toBe(true)
    }
    // Every product image has alt text.
    const noAlt = await page.locator("main img:not([alt]), main img[alt='']").count()
    expect.soft(noAlt, "images without alt").toBe(0)
    attachIssues(testInfo, issues)
    expect.soft(issues.console).toEqual([])
    expect.soft(issues.failed).toEqual([])
  })
}

test("gallery opens a lightbox, Esc closes it, focus stays inside", async ({ page }, testInfo) => {
  await page.goto("/lk/products/horizon-tote", { waitUntil: "networkidle" })
  const img = page.locator("main img").first()
  await img.click()
  const dialog = page.locator('[role=dialog][aria-modal=true]').first()
  const opened = await dialog.isVisible({ timeout: 3000 }).catch(() => false)
  testInfo.annotations.push({ type: "lightbox", description: `opened=${opened}` })
  expect(opened, "lightbox opens on image click").toBe(true)
  // Tab a few times; focus must stay inside the dialog.
  for (let i = 0; i < 6; i++) await page.keyboard.press("Tab")
  const inside = await dialog.evaluate((d) => d.contains(document.activeElement))
  expect.soft(inside, "focus trapped in lightbox").toBe(true)
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
})
