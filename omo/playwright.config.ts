import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3291";

export default defineConfig({
  testDir: "./tests",
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3291",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
