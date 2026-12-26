/// <reference types="node" />
import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:4173";

/** Browser checks run against the production build, so `npm run build` has to come first. */
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  use: { baseURL: url },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run preview -- --port 4173 --strictPort",
    url,
    reuseExistingServer: !process.env.CI,
  },
});
