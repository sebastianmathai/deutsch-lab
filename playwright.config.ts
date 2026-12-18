import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4181/deutsch-lab/";
export default defineConfig({
  testDir: "tests/e2e",
  use: {
    baseURL,
    viewport: { width: 1440, height: 1000 },
    actionTimeout: 5000,
  },
  globalSetup: "./tests/server.ts",
  workers: 1,
});
