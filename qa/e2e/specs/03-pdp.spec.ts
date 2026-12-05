import { test, expect, PRODUCTS, money, attachIssues } from "./fixtures"

for (const handle of PRODUCTS) {
  test(`PDP ${handle}: price, stock state, add button`, async ({ page, issues }, testInfo) => {
    const res = await page.goto(`/lk/products/${handle}`, { waitUntil: "load" })
    expect(res?.status()).toBe(200)
    await expect(page.getByTestId("product-title").first()).toBeVisible()

    const opts = page.locator("[data-testid=option-button]:not([disabled])")
    const addBtn = page.getByTestId("add-product-button").first()
    for (let i = 0; i < (await opts.count()) && !(await addBtn.isEnabled()); i++) {
      await opts.nth(i).click()
      await page.waitForTimeout(300)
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
    // Colour-swatch photos sit inside option buttons that already show the
    // colour name as text, so they are decorative (alt="") by design.
    const noAlt = await page
      .locator("main img:not([alt]), main img[alt='']")
      .filter({ hasNot: page.locator("xpath=ancestor::button[@data-testid='option-button']") })
      .count()
    expect.soft(noAlt, "images without alt").toBe(0)
    attachIssues(testInfo, issues)
    expect.soft(issues.console).toEqual([])
    expect.soft(issues.failed).toEqual([])
  })
}

test("gallery fullscreen opens, Esc closes; a11y semantics recorded", async ({ page }, testInfo) => {
  await page.goto("/lk/products/horizon-tote", { waitUntil: "load" })
  await page.getByRole("button", { name: "View fullscreen" }).first().click()
  const overlay = page.locator('div[style*="z-index: 99999"]').first()
  await expect(overlay, "fullscreen gallery opens").toBeVisible()
  const a11y = await overlay.evaluate((d) => ({
    role: d.getAttribute("role"),
    ariaModal: d.getAttribute("aria-modal"),
    closeLabelled: Array.from(d.querySelectorAll("button")).some((b) => /close/i.test(b.getAttribute("aria-label") || b.textContent || "")),
  }))
  for (let i = 0; i < 6; i++) await page.keyboard.press("Tab")
  const focusInside = await overlay.evaluate((d) => d.contains(document.activeElement))
  testInfo.annotations.push({ type: "a11y", description: JSON.stringify({ ...a11y, focusInside }) })
  expect.soft(a11y.role, "role=dialog").toBe("dialog")
  expect.soft(a11y.closeLabelled, "close button has accessible name").toBe(true)
  expect.soft(focusInside, "focus trapped").toBe(true)
  await page.keyboard.press("Escape")
  await expect(overlay, "Esc closes").toBeHidden()
})
