import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/dev",
  timeout: 60000,
  workers: 1,
});
