import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/production",
  timeout: 180000,
  workers: 1,
  use: { trace: "retain-on-failure" },
});
