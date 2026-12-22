import { it, expect } from "vitest";
import { createProject, defaultStyle } from "../../shared/model";
import { selectStyle, freezeStyle } from "./styleService";
it("keeps the snapshot independent and blocks changing a locked style", () => {
  const p = createProject(),
    s = defaultStyle();
  s.exampleAssetIds = ["a", "b", "c"];
  const selected = selectStyle(p, s);
  s.name = "Changed";
  expect(selected.style.name).toBe("Ink Comic");
  expect(selected.style.exampleAssetIds).toHaveLength(3);
  expect(() => selectStyle(freezeStyle(selected), s)).toThrow("STYLE_LOCKED");
});
