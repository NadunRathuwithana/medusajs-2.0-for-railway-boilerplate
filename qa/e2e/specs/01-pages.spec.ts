import { test, expect, KEY_PAGES, attachIssues } from "./fixtures"

// Home and key pages: 200, no console errors, no first-party 4xx/5xx,
// one H1, unique title + meta description, self canonical on cardle.lk.
const seen = { titles: new Map<string, string>(), descs: new Map<string, string>() }

for (const path of KEY_PAGES) {
  test(`page ${path} loads clean`, async ({ page, issues }, testInfo) => {
    const res = await page.goto(path, { waitUntil: "networkidle" })
    expect(res?.status(), "HTTP status").toBe(200)

    const title = await page.title()
    const desc = await page.locator('meta[name="description"]').getAttribute("content")
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href")
    const h1 = await page.locator("h1").count()
    const ogImage = await page.locator('meta[property="og:image"]').first().getAttribute("content").catch(() => null)

    testInfo.annotations.push({ type: "seo", description: JSON.stringify({ title, desc, canonical, h1, ogImage }) })
    attachIssues(testInfo, issues)

    expect.soft(title.length, "title present").toBeGreaterThan(10)
    expect.soft(desc?.length ?? 0, "meta description present").toBeGreaterThan(30)
    expect.soft(canonical, "canonical").toBe(`https://cardle.lk${path}`)
    expect.soft(h1, "exactly one h1").toBe(1)
    expect.soft(ogImage, "og:image").toMatch(/^https:\/\//)
    expect.soft(seen.titles.get(title), `title unique (dup of ${seen.titles.get(title)})`).toBeUndefined()
    if (desc) expect.soft(seen.descs.get(desc), `description unique (dup of ${seen.descs.get(desc)})`).toBeUndefined()
    seen.titles.set(title, path)
    if (desc) seen.descs.set(desc, path)

    expect.soft(issues.console, "console errors").toEqual([])
    expect.soft(issues.failed, "first-party failed requests").toEqual([])
  })
}

test("home: hero/banners and promo render, internal links resolve", async ({ page, request, issues }, testInfo) => {
  await page.goto("/lk", { waitUntil: "networkidle" })
  // Hero: some large image above the fold must have loaded.
  const heroImg = page.locator("main img").first()
  await expect(heroImg).toBeVisible()
  expect(await heroImg.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true)

  const hrefs = await page.$$eval("a[href]", (as) =>
    Array.from(new Set(as.map((a) => (a as HTMLAnchorElement).getAttribute("href") || "")))
  )
  const internal = hrefs.filter((h) => h.startsWith("/") && !h.startsWith("//")).slice(0, 60)
  const bad: string[] = []
  for (const h of internal) {
    const r = await request.get(h, { maxRedirects: 5 })
    if (r.status() >= 400) bad.push(`${r.status()} ${h}`)
  }
  testInfo.annotations.push({ type: "links", description: `${internal.length} checked` })
  attachIssues(testInfo, issues)
  expect(bad, "broken internal links on home").toEqual([])
})
