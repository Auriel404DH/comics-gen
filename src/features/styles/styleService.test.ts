import { it, expect } from "vitest";
import { createProject, defaultStyle } from "../../shared/model";
import { selectStyle, freezeStyle, createStyleCopy } from "./styleService";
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
it("creates an independent user copy while retaining references and lettering", () => {
  const source = defaultStyle();
  source.exampleAssetIds = ["ref"];
  const copy = createStyleCopy(source);
  expect(copy.id).not.toBe(source.id);
  expect(copy.exampleAssetIds).toEqual(["ref"]);
  copy.letteringDefaults.dialogue.fontSize = 80;
  expect(source.letteringDefaults.dialogue.fontSize).toBe(30);
});
