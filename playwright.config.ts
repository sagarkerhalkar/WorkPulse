import { defineConfig, devices } from "@playwright/test";

/**
 * Cross-browser + cross-device checks (runs in GitHub Actions on every push).
 * Engines: Chromium (Chrome/Edge), Firefox, WebKit (Safari). Devices: laptop, tablet, phones.
 */
const PORT = Number(process.env.E2E_PORT ?? 3123);
const local = process.env.CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } : {};

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: { command: `npx next start -p ${PORT}`, port: PORT, reuseExistingServer: !process.env.CI, timeout: 120_000 },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], ...local } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "tablet", use: { ...devices["iPad Pro 11"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 7"], ...local } },
    { name: "mobile-safari", use: { ...devices["iPhone 14"] } },
  ],
});
