import { defineConfig, devices } from "@playwright/test";

// Start this with `npm test`, which runs scripts/e2e.sh. That script starts
// Strapi and the website and passes their addresses in here.
export default defineConfig({
  testDir: "tests",
  // The tests share one Strapi, so they go one at a time.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.CLIENT_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "sample content", testMatch: "sample.spec.ts" },
    { name: "sign in", testMatch: "sign-in.setup.ts" },
    {
      name: "editor",
      testMatch: "editor.spec.ts",
      dependencies: ["sign in"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 }, storageState: ".auth/editor.json" },
    },
    { name: "hiker", testMatch: "hiker.spec.ts", use: { ...devices["iPhone 14"], browserName: "chromium" } },
  ],
});
