import { it, expect } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { buildPrompt, selectReferences } from "./buildPrompt";
function fixture() {
  const p = createProject();
  p.story.setting = "Mars";
  p.frames.f = makeFrame({
    id: "f",
    action: "Open the hatch",
    composition: "Close up",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  p.frames.f.variants = [
    {
      id: "v",
      assetId: "current",
      crop: { scale: 1, offsetX: 0, offsetY: 0 },
      lettering: [],
    },
  ];
  p.frames.f.activeVariantId = "v";
  p.pages = [makePage("page", ["f"])];
  return p;
}
it("distinguishes refine from fresh and includes all three context levels", () => {
  const p = fixture();
  expect(buildPrompt(p, "f", "refine", "More light", [])).toContain("current");
  const fresh = buildPrompt(p, "f", "fresh", "", []);
  expect(fresh).not.toContain("current");
  expect(fresh).toContain("Mars");
  expect(fresh).toContain("Open the hatch");
  expect(fresh).toContain("no text");
  expect(selectReferences(p, "f")).not.toContain("current");
});
it("keeps a manually selected current image in fresh while avoiding an edit instruction", () => {
  const prompt = buildPrompt(fixture(), "f", "fresh", "", ["current"]);
  expect(prompt).toContain("1. current:");
  expect(prompt).not.toContain("previous panel to refine");
});
it("includes the panel proportions and updates them after a layout change", () => {
  const p = fixture();
  expect(buildPrompt(p, "f", "initial", "", [])).toContain("1016 × 1856");
  p.pages[0].templateId = "custom";
  p.pages[0].panelLayouts = {
    f: {
      x: 32,
      y: 32,
      width: 600,
      height: 300,
      shape: "slant",
      borderWidth: 0,
      borderColor: "#ffffff",
      zIndex: 0,
    },
  };
  const prompt = buildPrompt(p, "f", "initial", "", []);
  expect(prompt).toContain("600 × 300");
  expect(prompt).toContain("slant");
  expect(prompt).toContain("Do not draw the panel border");
});
