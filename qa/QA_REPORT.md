# Cardle live QA report

Target: https://cardle.lk (storefront) and https://api.cardle.lk (backend), both on commit 05c81d1 (v2).
Fix branch: `live-fixes` (from 05c81d1). Nothing deployed by QA.
Started: 2026-12-05 (Asia/Colombo).

Note on the brief: it says fixes go on `contabo` and media is on Cloudflare R2. Live now runs v2, so fixes go on `live-fixes`. Media is served from media.cardle.lk (MinIO behind Cloudflare), not R2.

## Summary

| Area | Tests run | Pass | Fail | Notes |
|---|---|---|---|---|
| 1 Setup | - | - | - | Specs in `qa/e2e/specs`. Browsers blocked by sandbox allowlist (see Blockers) |
| 2 Functional (read-only) | pending | | | Waiting on domain access |
| 3 Test orders | not started | | | |
| 5 Security (partial, curl from VPS) | 14 | 11 | 3 | See SEC items |
| 6 SEO (partial) | 4 | 3 | 1 | |

## Blockers
- B-01: QA sandbox cannot reach cardle.lk, api.cardle.lk, media.cardle.lk, or the Playwright browser CDN (cdn.playwright.dev, playwright.download.prss.microsoft.com). Needs them in the allowed domains. Curl checks so far were run from the VPS, low volume.

## Issues

| ID | Sev | Area | URL | Finding | Expected vs actual | Status |
|---|---|---|---|---|---|---|
| REG-01 | P2 | Region | https://cardle.lk/ | Country routing reads `x-vercel-ip-country` (middleware.ts:91). Cloudflare sends `cf-ipcountry`, so every visitor lands on /lk. Only one region exists (LKR), so international checkout (matrix #8) cannot be tested. | Expected: route by Cloudflare country. Actual: always /lk. Fine while LK-only; needs a decision before selling abroad. | open, needs decision |
| SEC-01 | P3 | Security / CSP | all storefront pages | CSP (report-only) `connect-src` still lists `https://meilisearch-uat.up.railway.app` (old Railway host). Storefront also logs "Failed to fetch Meilisearch search key" on boot. | Expected: only current hosts. Actual: stale Railway host. Search impact to be confirmed in browser. | open |
| SEC-02 | P3 | Security / admin | https://api.cardle.lk/app | Admin login has no `noindex` (no meta robots, no X-Robots-Tag, api robots.txt is 404). | Expected: admin not indexable. Actual: indexable if linked. | open |
| SEC-03 | P2 | Security / dev | https://api-dev.cardle.lk/app | Dev admin login page is public (dev storefront is behind basic auth, dev API is not). Not linked from live. | Expected: dev not public. Actual: dev admin reachable by anyone. | open |
| SEO-01 | P3 | SEO | https://cardle.lk/lk/collections/uncategorized | "Uncategorized" collection is in sitemap.xml. | Expected: only real collections. | open |

## Passed checks (so far)
- Security headers on storefront: HSTS (1y, includeSubDomains), X-Frame-Options SAMEORIGIN, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin. CSP present but report-only.
- CORS on api.cardle.lk: allowed origin https://cardle.lk echoed; unknown origin gets no allow-origin header (preflight 204 without ACAO), so browsers block it.
- Publishable key on /admin/orders: 401.
- Error responses: no stack traces (unknown_error / not_found JSON only).
- Source maps: /_next/static/chunks/main.js.map 404.
- 404s: unknown product, page and collection return 404.
- robots.txt: allows crawl, blocks cart/checkout/account/search/order/api/admin.
- sitemap.xml: 31 URLs, no dev hosts, no QA or internal packing product.
- dev.cardle.lk behind basic auth (401); no dev links in live home HTML.

## Test order log
| # | Order ID | Method | Amount | Result | Email | Pixel/GA4 | Cancelled | Refunded |
|---|---|---|---|---|---|---|---|---|

## Cleanup checklist
- [ ] QA product hidden/archived
- [ ] All QA orders cancelled/refunded
- [ ] QA customer accounts listed

## Final verdict
Pending.
