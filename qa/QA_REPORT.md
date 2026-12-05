# Cardle live QA report

Target: https://cardle.lk and https://api.cardle.lk. Live since 2026-12-05 ~05:45 on commit 6651815 (`live-fixes`); before that 05c81d1 (v2).
Fix branch: `live-fixes` (from 05c81d1). Nothing deployed by QA.
Started 2026-12-05 (Asia/Colombo). Suite: `qa/e2e` (Playwright 1.56, read-only by default, analytics hosts blocked).

Notes on the brief: live now runs v2, so fixes go on `live-fixes`, not `contabo`. Media is served from media.cardle.lk (MinIO behind Cloudflare), not R2.

## Summary

| Area | Tests run | Pass | Fail | Notes |
|---|---|---|---|---|
| 1 Setup | - | - | - | Chromium, Firefox, WebKit installed. Sandbox proxy needs a route workaround for Next chunk URLs (test-side only) |
| 2 Functional, Chromium | 71 | 67 | 4 | All 4 fails are real findings: CHK-01, SRCH-01, A11Y-01, CHK-03 |
| 2 Functional, Firefox | 71 | 66 | 5 | Same 4 + payment-rules timing (CHK-04; spec now polls) |
| 2 Functional, WebKit | 71 | 65 | 6 | Same 4 + 2 console-only "Failed to fetch RSC payload, falling back to browser navigation" (sandbox proxy, see OBS-01) |
| 3 Test orders | not started | | | Waiting on QA product decision (see Decisions) |
| 5 Security (partial, curl) | 14 | 11 | 3 | SEC-01..03 |
| 6 SEO (partial) | 18 | 17 | 1 | SEO-01 |

## Issues

| ID | Sev | Area | URL | Finding | Expected vs actual | Status |
|---|---|---|---|---|---|---|
| CHK-01 | P0 | Checkout | /lk/checkout | Delivery auto-select refreshes the cart ~2-3 s after load; the address form then re-copies `cart.shipping_address` (still empty) over what the customer typed. Autofill-style fill right after load lost 6 of 7 fields on live. Customer sees "Please complete your contact and address details". Repro: add any bag, open checkout, fill all fields within 2 s, wait 8 s. | Expected: typed values kept. Actual: wiped. | Fixed in `9a44ffb`, deployed in 6651815. Live: 9/9 passes (3 runs x Chromium, Firefox, WebKit). Closed |
| CHK-04 | P2 | Checkout / payment | /lk/checkout | Card discount appears ~2 s after choosing Card and takes 3-7 s to clear after switching to COD (Chromium and Firefox). During that window the summary shows the card discount on a COD cart. Backend guard (complete-cart-guards) should reject such an order; to be confirmed with a real COD order in section 3. | Expected: discount removed before COD can be placed (or Place Order disabled while it syncs). | open, verify in section 3 |
| INV-01 | P2 | Inventory (admin data) | admin | 32 of 41 variants have `manage_inventory=false` + backorder allowed, so any quantity can be ordered (cart accepted 13 x Horizon Green). Of the 9 tracked variants, 7 are out of stock. | Decision: intentional (made to order)? If not, enable inventory per variant. Section 3 stock checks only apply to tracked variants. | open, needs decision |
| REG-01 | P2 | Region | / | Country routing reads `x-vercel-ip-country` (middleware.ts:91); Cloudflare sends `cf-ipcountry`. Every country lands on /lk (verified LK/GB/US/AU/unknown, /gb /us /au /xx all 308 to /lk). Only an LKR region exists, so matrix #8 (intl card) is not testable. | Fine while LK-only. Needs a decision before selling abroad. | open, needs decision |
| A11Y-01 | P2 | Accessibility | /lk/products/* | PDP fullscreen gallery ("View fullscreen") is not a dialog: no role=dialog / aria-modal, close button has no accessible name, focus not trapped (Tab leaves it). Esc does close it. | Expected: dialog semantics + focus trap. | open |
| SEC-03 | P2 | Security / dev | https://api-dev.cardle.lk/app | Dev admin login is public (dev storefront is behind basic auth, dev API is not). Not linked from live. | Expected: dev not public. | open |
| FEED-01 | P3 | Feeds | /feed/meta-catalog.xml, /feed/google-merchant.xml | Feeds included products with metadata.internal (packing line, QA items). | Fixed in 6651815, deployed. Live: 13 products / 39 items, no internal items (Heritage and Cardle Cloud omitted by design: every variant out of stock). | Closed |
| SRCH-01 | P3 | Search | /lk/results/tote | Out of scope (search not launched; search tests removed). Search returns 0 for every query. Storefront queries `meilisearch-uat.up.railway.app` (dead, 404 "Application not found"); the VPS Meilisearch (`meili-dev`) has no product index for live. Search entry is hidden in the nav on live (NEXT_PUBLIC_FEATURE_SEARCH_ENABLED unset), so customers can only reach it by URL. | Logged only. Fix when search is turned on (point at a live index or fall back to Medusa `q` search). | open |
| SEC-01 | P3 | CSP | all pages | CSP (report-only) `connect-src` still lists the Railway Meilisearch host. | Remove with SRCH-01. | open |
| CHK-02 | P3 | Checkout / money | /lk/checkout | Card 5% discount produces fractional rupees (Rs 99.60 on Rs 1,992; totals like Rs 15,012.20). | Expected: whole rupees (round discount). | open |
| CHK-03 | P3 | Checkout | /lk/checkout | 9-digit mobile without leading 0 (771234567) rejected; 0771234567 and +94771234567 accepted, 12345 and letters rejected. | Could accept and normalise to 077... | open |
| COPY-01 | P3 | Content | /lk/checkout | Terms line says "...read Medusa Store's Privacy Policy". | Should say Cardle. | open |
| SEC-04 | P3 | CSP / content | /lk/about | About page loads an image from images.unsplash.com, which the CSP img-src does not allow. Report-only today, so it shows; enforcing the CSP would break it. | Host the image on media.cardle.lk or add the host. | open |
| TRK-01 | P3 | Tracking | all pages | Firefox: cookie "_fbp" rejected for invalid domain. | Pixel cookie domain should match cardle.lk. | open |
| SEC-02 | P3 | Admin | https://api.cardle.lk/app | Admin login has no noindex (no meta robots, no X-Robots-Tag, api robots.txt 404). | Admin not indexable. | open |
| SEO-01 | P3 | SEO | /lk/collections/uncategorized | "Uncategorized" collection is in sitemap.xml and the footer, and shows an empty state. | Hide from sitemap/footer or delete the collection. | open |

## Observations (not issues)
- OBS-01: WebKit through the QA sandbox proxy logs "Failed to fetch RSC payload ... Load failed" on client navigations; Next falls back to a full page load and the flow works. Not seen in Chromium/Firefox. Verify once on a real iPhone (Safari) to rule out a live issue.
- OBS-02: The QA sandbox proxy 404s browser requests for Next chunk URLs containing [countryCode]/(main); the suite re-fetches those through Playwright. Live is unaffected (curl from VPS and sandbox return 200).

## Passed (Chromium, same results in Firefox and WebKit unless noted)
- 14 key pages: 200, exactly one H1, title + description present and unique, self canonical on cardle.lk, og:image, no console errors, no first-party 4xx/5xx.
- Home: hero image loads, 31 internal links all resolve.
- Store: products and LKR prices render; sort price asc/desc correct; categories/collections render; empty collection shows an empty state. No pagination (single page of 12).
- Search: no-results state, XSS payload / encoded chars / Sinhala do not break the page or execute script.
- 15 PDPs: price shown, in-stock variants addable, out-of-stock (heritage-tote, cardle-cloud) shows "Out of stock" and blocks add. All product images have alt text.
- Cart: add, persists on reload and in a new tab, mini cart subtotal = cart page, qty 2 doubles subtotal (1,992 -> 3,984), remove -> empty state.
- Checkout (no orders): LKR 500 shipping, total = subtotal + shipping (1,992 + 500 = 2,492). Card radio applies "Credit/Debit Card Off (5%)", code not shown, removed when switching to COD. COD disabled over LKR 8,000 with message (cart 15,012). Typed CARD_5/card_5 refused with "applied automatically when you pay by card"; other guesses invalid; no discount applied in any case. Invalid code shows an error.
- Region: / -> /lk for all countries; unknown country prefixes fall back to /lk.
- Security (curl): HSTS, X-Frame-Options, nosniff, Referrer-Policy present (CSP report-only). CORS allows only https://cardle.lk. Publishable key on /admin/orders = 401. No stack traces in errors. No public source maps. Unknown pages 404. robots.txt blocks cart/checkout/account/search/order/admin. sitemap: 31 URLs, no dev hosts. dev.cardle.lk behind basic auth, not linked from live.
- No QA traffic caused 429 or 5xx on the backend (checked logs).

## Deploy log
| When | App | Commit | Verified |
|---|---|---|---|
| 2026-12-05 ~05:45 | backend-prod | 6651815 | health 200, feeds OK |
| 2026-12-05 ~05:45 | storefront-prod | 6651815 | CHK-01 9/9, Chromium regression 63/65 (2 = open A11Y-01, CHK-03) |
| 2026-12-05 ~06:45 | both | 99ef474 | CHK-03 (5/5 phone cases), COPY-01, SEC-01/04 (CSP header), SEC-02 (api robots.txt), SEO-01 (sitemap 30 URLs, footer) verified; CHK-01 still passes; health + feeds 200 |

## Decisions (answered)
QA product: fix feeds first, then an internal QA product (done: feed fix live). Server-side analytics: log for filtering.

## Decisions needed before section 3 (original notes)
1. QA product hiding (brief: ask if it can't be hidden cleanly). It can't today: `metadata.internal` hides a product from listings and sitemap but also 404s its PDP, and the Meta/Google Merchant feeds do not filter it, so it would reach your ad catalogs. Options in chat.
2. Server-side analytics: browser Pixel/GA4 can be intercepted in tests (counted, never sent). Server-side Meta CAPI and GA4 Measurement Protocol purchases will still send for test orders unless META_TEST_EVENT_CODE is set (backend-wide).

## Test order log
| # | Order ID | Method | Amount | Result | Email | Pixel/GA4 | Cancelled | Refunded |
|---|---|---|---|---|---|---|---|---|

## Cleanup checklist
- [ ] QA product hidden/archived
- [ ] All QA orders cancelled/refunded
- [ ] QA customer accounts listed
- Read-only runs created only abandoned carts (no orders).

## Final verdict
Pending section 3. CHK-01 is live, so checkout is safe for paid traffic from a form-entry standpoint; payment flows are verified in section 3.


## Status updates (2026-12-05 06:50)
- Fixed and live in 99ef474: CHK-03 (f03491a), COPY-01 (019dd8c), SEC-01 + SEC-04 (94ea9ee), SEC-02 (c0ead95), SEO-01 (99ef474).
- Skipped by decision: INV-01, REG-01. Note for REG-01: no domain is proxied by Cloudflare (all resolve straight to the VPS).
- SEC-03: left for Nadun (needs a password on api-dev /app, or the dev admin turned off).
- Search: out of scope (not launched).
- Still open: CHK-04 (verify in section 3), A11Y-01, CHK-02, TRK-01.
