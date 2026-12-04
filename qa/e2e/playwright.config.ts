import { defineConfig, devices } from "@playwright/test"

// Read-only by default. Specs that create orders are skipped unless QA_ORDERS=1.
// Chromium uses the system Chrome (channel "chrome") when bundled browsers are unavailable.
const BASE = process.env.BASE_URL || "https://cardle.lk"
const useSystemChrome = process.env.PW_SYSTEM_CHROME !== "0"

export default defineConfig({
  testDir: "./specs",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false, // low volume against production
  workers: 1,
  retries: 0,
  reporter: [["list"], ["json", { outputFile: "results/results.json" }]],
  use: {
    baseURL: BASE,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "en-LK",
    timezoneId: "Asia/Colombo",
    extraHTTPHeaders: { "x-qa-run": "cardle-qa" },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], ...(useSystemChrome ? { channel: "chrome" } : {}) },
    },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"], ...(useSystemChrome ? { channel: "chrome" } : {}) },
    },
  ],
})
