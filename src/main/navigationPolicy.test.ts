import { it, expect } from "vitest";
import { isAllowedDevReload } from "./navigationPolicy";
it("allows Vite to reload its exact renderer document with normalized URL", () => {
  expect(
    isAllowedDevReload("http://localhost:5173/", "http://localhost:5173"),
  ).toBe(true);
});
it.each([
  "https://example.com/",
  "http://localhost:5173.evil.test/",
  "http://localhost:5173@evil.test/",
  "http://localhost:5173/other",
  "http://localhost:5173/?other=1",
  "file:///C:/Windows/",
  "javascript:alert(1)",
  "invalid",
])("blocks navigation away from the editor: %s", (url) => {
  expect(isAllowedDevReload(url, "http://localhost:5173")).toBe(false);
});
it("keeps packaged navigation blocked", () => {
  expect(isAllowedDevReload("file:///editor/index.html", undefined)).toBe(
    false,
  );
});
