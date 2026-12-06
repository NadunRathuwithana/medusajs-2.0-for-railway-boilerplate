import { test, expect, addFirstAvailable, attachIssues } from "./fixtures"

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" })
// Probe: full COD checkout up to the Place order button. Never clicks it.
test("COD checkout reaches an enabled Place order button", async ({ page, issues }, testInfo) => {
  const errs: string[] = []
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message))
  await addFirstAvailable(page, "essential-tote")
  await page.goto("/lk/checkout", { waitUntil: "load" })
  await page.waitForTimeout(6000)
  await page.getByTestId("shipping-first-name-input").fill("QA")
  await page.getByTestId("shipping-last-name-input").fill("TEST")
  await page.getByTestId("shipping-address-input").fill("QA TEST DO NOT SHIP, 1 Test Road")
  await page.getByTestId("shipping-postal-code-input").fill("00300")
  await page.getByTestId("shipping-city-input").fill("Colombo")
  await page.getByTestId("shipping-email-input").fill("qa+probe@cardle.lk")
  await page.getByTestId("shipping-phone-input").fill("0771234567")
  await page.getByTestId("shipping-phone-input").blur()
  await page.waitForTimeout(3000)
  const delivery = page.getByTestId("delivery-option-radio")
  if (await delivery.count()) await delivery.first().click()
  await page.waitForTimeout(2500)
  const cod = page.getByRole("radio", { name: /Cash on delivery/i }).first()
  await cod.click()
  await page.waitForTimeout(4000)
  const btn = page.getByTestId("submit-order-button")
  const count = await btn.count()
  const visible = count ? await btn.first().isVisible() : false
  const enabled = count ? await btn.first().isEnabled() : false
  const text = count ? (await btn.first().innerText()).trim() : ""
  // any terms checkbox gating the button?
  const checkboxes = await page.locator("input[type=checkbox]").count()
  const body = await page.locator("main").innerText()
  testInfo.annotations.push({ type: "button", description: JSON.stringify({ count, visible, enabled, text, checkboxes }) })
  testInfo.annotations.push({ type: "errors", description: JSON.stringify(errs.concat(issues.console)) })
  testInfo.annotations.push({ type: "reviewText", description: body.slice(body.lastIndexOf("Review") >= 0 ? body.lastIndexOf("Review") : 0).slice(0, 600) })
  await page.screenshot({ path: "/tmp/probe_checkout_m.png", fullPage: true })
  attachIssues(testInfo, issues)
  expect(enabled, "Place order enabled").toBe(true)
})
