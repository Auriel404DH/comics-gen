import { it, expect, vi } from "vitest";
import { loadFonts, fontFamilyFor } from "./fonts";
it("reports failed bundled font loads and uses a deterministic fallback", async () => {
  vi.stubGlobal("document", {
    fonts: {
      load: async () => {
        throw Error("Missing file");
      },
      ready: Promise.resolve(),
    },
  });
  const result = await loadFonts(["comic-sans"]);
  expect(result.missing).toEqual(["comic-sans"]);
  expect(fontFamilyFor("comic-sans")).toBe("Arial");
  vi.unstubAllGlobals();
});
