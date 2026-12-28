import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  timeout: 90000,
  fullyParallel: true,
  workers: 3,
  expect: { timeout: 20000 },
  use: {
    baseURL: "http://127.0.0.1:4186",
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: [
    {
      command:
        "npm run " +
        (process.env.PW_DEV ? "dev" : "preview") +
        " -- --host 127.0.0.1 --port 4186 --strictPort",
      url: "http://127.0.0.1:4186",
    },
    {
      // Serves dist/, so build first.
      command: "node tests/server.mjs",
      url: "http://127.0.0.1:4187",
    },
  ],
});
