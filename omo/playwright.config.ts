import { defineConfig } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT || 3291);
const baseURL = `http://127.0.0.1:${port}`;

const guestbookFile = "test-results/guestbook-" + process.pid + ".json";
export default defineConfig({
  metadata: { guestbookFile },
  testDir: "./tests",
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: `npm run ${process.env.PLAYWRIGHT_PRODUCTION === "1" ? "start" : "dev"} -- --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    // Never publish test notes to a developer's guestbook.
    env: {
      OMO_GUESTBOOK_FILE: guestbookFile,
      OMO_EDITOR_FILE: guestbookFile + ".articles",
      VERCEL: "0",
    },
    reuseExistingServer: false,
  },
});
