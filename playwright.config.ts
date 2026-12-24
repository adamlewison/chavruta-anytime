import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  timeout: 90000,
  expect: { timeout: 10000 },
  use: {
    baseURL: "http://127.0.0.1:3198",
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    launchOptions: { args: ["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"] },
    screenshot: "only-on-failure",
    actionTimeout: 10000,
  },
});
