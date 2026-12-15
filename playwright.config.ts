import { defineConfig } from "@playwright/test";

const PORT = 3100;
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  workers: 1,
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", channel: process.env.PW_CHANNEL ?? "chrome" },
  projects: [{ name: "desktop", use: { viewport: { width: 1280, height: 900 } } }, { name: "mobile", use: { viewport: { width: 375, height: 800 } } }],
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 240_000,
    reuseExistingServer: false,
    env: { RATE_LIMIT_OFF: "true", GHL_MODE: "mock", GHL_WEBHOOK_SECRET: "test-secret", RESUME_TOKEN_SECRET: "test-resume-secret", NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}` },
  },
});
