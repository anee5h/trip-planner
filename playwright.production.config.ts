import { defineConfig, devices } from "@playwright/test";

const monitorSuffix =
  " meguruto-monitor/1.0 (+https://github.com/anee5h/trip-planner)";
const productionBaseUrl =
  process.env.PRODUCTION_BASE_URL ?? "https://meguruto.app";
const monitorReport = process.env.PRODUCTION_MONITOR_BROWSER_REPORT;

export default defineConfig({
  testDir: "./e2e-prod",
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 12_000,
  },
  retries: process.env.CI ? 1 : 0,
  // The monitor emits the final GitHub annotation after checking the alias.
  reporter: monitorReport
    ? [["list"], ["json", { outputFile: monitorReport }]]
    : [["list"], ["github"]],
  use: {
    baseURL: productionBaseUrl,
    locale: "en-US",
    timezoneId: "Asia/Tokyo",
    serviceWorkers: "block",
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium-desktop",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        userAgent: devices["Desktop Chrome"].userAgent + monitorSuffix,
        viewport: { width: 1440, height: 900 },
        isMobile: false,
        hasTouch: false,
      },
    },
    {
      name: "chromium-mobile",
      use: {
        ...devices["iPhone 13"],
        browserName: "chromium",
        userAgent: devices["iPhone 13"].userAgent + monitorSuffix,
      },
    },
  ],
});
