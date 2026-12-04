import { test, expect, money, addFirstAvailable, attachIssues } from "./fixtures"
import type { Page } from "@playwright/test"

// Read-only: fills the checkout and stops BEFORE any payment button.
// Never clicks submit-order-button / submit-onepay-button / gateway redirects.

async function fillAddress(page: Page, phone = "0771234567", caseId = "ro") {
  // Live has CHK-01 (cart refresh ~2-3s after load wipes the form). Wait it out
  // so these specs test the rest of checkout; CHK-01 has its own spec below.
  await page.waitForTimeout(6000)
  await page.getByTestId("shipping-first-name-input").fill("QA")
  await page.getByTestId("shipping-last-name-input").fill("TEST")
  await page.getByTestId("shipping-address-input").fill("QA TEST DO NOT SHIP, 1 Test Road")
  await page.getByTestId("shipping-postal-code-input").fill("00300")
  await page.getByTestId("shipping-city-input").fill("Colombo")
  await page.getByTestId("shipping-email-input").fill(`qa+${caseId}@cardle.lk`)
  await page.getByTestId("shipping-phone-input").fill(phone)
  await page.getByTestId("shipping-phone-input").blur()
  await page.waitForTimeout(2500) // live checkout autosaves the address
}

async function totals(page: Page) {
  const get = async (id: string) => money(await page.getByTestId(id).first().textContent({ timeout: 3000 }).catch(() => null))
  return {
    subtotal: await get("cart-subtotal"),
    shipping: await get("cart-shipping"),
    discount: await get("cart-discount"),
    packing: await get("cart-packing-row"),
    total: await get("cart-total"),
  }
}

test("guest checkout: address, LKR 500 shipping, totals math", async ({ page, issues }, testInfo) => {
  await addFirstAvailable(page, "essential-tote")
  await page.goto("/lk/checkout", { waitUntil: "load" })
  await fillAddress(page)
  const delivery = page.getByTestId("delivery-option-radio")
  if (await delivery.count()) await delivery.first().click()
  await page.waitForTimeout(2500)
  const t = await totals(page)
  testInfo.annotations.push({ type: "totals", description: JSON.stringify(t) })
  expect.soft(t.shipping, "island-wide flat LKR 500").toBe(500)
  const disc = isNaN(t.discount) ? 0 : Math.abs(t.discount)
  const pack = isNaN(t.packing) ? 0 : t.packing
  expect.soft(t.total, "subtotal + packing + shipping - discount").toBe(t.subtotal + pack + t.shipping - disc)
  attachIssues(testInfo, issues)
  expect.soft(issues.console).toEqual([])
  expect.soft(issues.failed).toEqual([])
})

for (const [phone, ok] of [["0771234567", true], ["+94771234567", true], ["771234567", true], ["12345", false], ["abcdefghij", false]] as const) {
  test(`phone validation: ${phone} -> ${ok ? "accepted" : "rejected"}`, async ({ page }, testInfo) => {
    await addFirstAvailable(page, "essential-tote")
    await page.goto("/lk/checkout", { waitUntil: "load" })
    await fillAddress(page, phone)
    const err = await page.locator("[data-testid=address-error], [role=alert], .text-rose-500, .text-red-500").allTextContents()
    const phoneErr = err.filter((e) => /phone|mobile|number/i.test(e))
    testInfo.annotations.push({ type: "errors", description: JSON.stringify(err) })
    if (ok) expect.soft(phoneErr).toEqual([])
    else expect.soft(phoneErr.length, "invalid phone flagged").toBeGreaterThan(0)
  })
}

test("payment rules: card discount label, removal on switch; COD visible", async ({ page }, testInfo) => {
  await addFirstAvailable(page, "essential-tote")
  await page.goto("/lk/checkout", { waitUntil: "load" })
  await fillAddress(page)
  const delivery = page.getByTestId("delivery-option-radio")
  if (await delivery.count()) await delivery.first().click()
  await page.waitForTimeout(2500)

  const names = await page.getByRole("radio").evaluateAll((rs) => rs.map((r) => (r.getAttribute("aria-label") || r.textContent || "").trim().slice(0, 60)))
  testInfo.annotations.push({ type: "methods", description: JSON.stringify(names) })

  const card = page.getByRole("radio", { name: /Credit\/?\s?Debit Card/i }).first()
  const cod = page.getByRole("radio", { name: /Cash on delivery/i }).first()
  await card.click()
  await expect.poll(async () => (await page.getByTestId("discount-row").allTextContents().catch(() => [])).join(" "), { timeout: 12000 }).toMatch(/Credit\/Debit Card Off/i)
  const discRow = await page.getByTestId("discount-row").allTextContents().catch(() => [])
  const discAmt = money(await page.getByTestId("cart-discount").first().textContent({ timeout: 3000 }).catch(() => null))
  testInfo.annotations.push({ type: "cardDiscount", description: JSON.stringify({ discRow, discAmt }) })
  expect.soft(discRow.join(" "), "labelled Credit/Debit Card Off").toMatch(/Credit\/Debit Card Off/i)
  expect.soft(discRow.join(" "), "code itself not shown").not.toMatch(/CARD_5/)

  await cod.click()
  const t0 = Date.now()
  await expect.poll(async () => money(await page.getByTestId("cart-discount").first().textContent({ timeout: 1000 }).catch(() => null)), { timeout: 15000 }).toBeNaN()
  testInfo.annotations.push({ type: "codClearMs", description: String(Date.now() - t0) })
  const discAfter = money(await page.getByTestId("cart-discount").first().textContent({ timeout: 3000 }).catch(() => null))
  testInfo.annotations.push({ type: "afterCOD", description: String(discAfter) })
  expect.soft(isNaN(discAfter) || discAfter === 0, "card discount removed for COD").toBe(true)
})

test("COD blocked over LKR 8,000 (no order is placed)", async ({ page }, testInfo) => {
  // Add enough of the priciest in-stock bag to exceed 8,000.
  await addFirstAvailable(page, "cardle-voyage", 3)
  await page.goto("/lk/checkout", { waitUntil: "load" })
  await fillAddress(page)
  const delivery = page.getByTestId("delivery-option-radio")
  if (await delivery.count()) await delivery.first().click()
  await page.waitForTimeout(2500)
  const t = await totals(page)
  testInfo.annotations.push({ type: "total", description: String(t.total) })
  test.skip(!(t.total > 8000), `cart total ${t.total} not over 8,000`)
  const codRadio = page.getByRole("radio", { name: /Cash on delivery/i }).first()
  const disabled = await codRadio.evaluate((el) => el.getAttribute("aria-disabled") === "true" || el.hasAttribute("disabled") || el.hasAttribute("data-disabled"))
  const note = [await page.locator("body").innerText()].map((t) => (t.match(/Cash on delivery is available[^.]*\./) || [""])[0])
  testInfo.annotations.push({ type: "cod", description: JSON.stringify({ disabled, note }) })
  expect(disabled || note.join(" ").includes("8,000"), "COD blocked with message").toBe(true)
})

test.describe("promo codes", () => {
  test.beforeEach(async ({ page }) => {
    await addFirstAvailable(page, "essential-tote")
    await page.goto("/lk/checkout", { waitUntil: "load" })
    await page.waitForTimeout(4000)
  })
  for (const code of ["CARD_5", "card_5", "CARD5", "CARD-5", "CARDOFF", "ONEPAY_5"]) {
    test(`card promo cannot be typed: ${code}`, async ({ page }, testInfo) => {
      const btn = page.getByTestId("add-discount-button")
      if (await btn.isVisible().catch(() => false)) await btn.click()
      await page.getByTestId("discount-input").fill(code)
      await page.getByTestId("discount-apply-button").click()
      await page.waitForTimeout(2500)
      const err = await page.getByTestId("discount-error-message").textContent({ timeout: 3000 }).catch(() => null)
      const applied = money(await page.getByTestId("cart-discount").first().textContent({ timeout: 3000 }).catch(() => null))
      testInfo.annotations.push({ type: "result", description: JSON.stringify({ err, applied }) })
      expect(isNaN(applied) || applied === 0, "no discount applied").toBe(true)
    })
  }
  test("invalid code shows an error", async ({ page }) => {
    const btn = page.getByTestId("add-discount-button")
    if (await btn.isVisible().catch(() => false)) await btn.click()
    await page.getByTestId("discount-input").fill("NOTAREALCODE123")
    await page.getByTestId("discount-apply-button").click()
    await expect(page.getByTestId("discount-error-message")).toBeVisible({ timeout: 10000 })
  })
})

// CHK-01 regression: an autofill-style fill right after load must survive the
// cart refresh caused by delivery auto-select.
test("autofill right after load keeps every field (CHK-01)", async ({ page }, testInfo) => {
  await addFirstAvailable(page, "essential-tote")
  await page.goto("/lk/checkout", { waitUntil: "load" })
  const data: Record<string, string> = { "first-name": "QA", "last-name": "TEST", address: "QA TEST DO NOT SHIP, 1 Test Road", "postal-code": "00300", city: "Colombo", email: "qa+chk01@cardle.lk", phone: "0771234567" }
  for (const [k, v] of Object.entries(data)) await page.getByTestId(`shipping-${k}-input`).fill(v)
  await page.waitForTimeout(8000)
  const lost: string[] = []
  for (const [k, v] of Object.entries(data)) if ((await page.getByTestId(`shipping-${k}-input`).inputValue()) !== v) lost.push(k)
  testInfo.annotations.push({ type: "lost", description: JSON.stringify(lost) })
  expect(lost, "fields wiped by cart refresh").toEqual([])
})
