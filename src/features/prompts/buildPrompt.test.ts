import { it, expect } from "vitest";
import { createProject, makeFrame } from "../../shared/model";
import { buildPrompt, selectReferences } from "./buildPrompt";
it("distinguishes refine from fresh and includes all three context levels", () => {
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
  expect(buildPrompt(p, "f", "refine", "More light", [])).toContain("current");
  const fresh = buildPrompt(p, "f", "fresh", "", []);
  expect(fresh).not.toContain("current");
  expect(fresh).toContain("Mars");
  expect(fresh).toContain("Open the hatch");
  expect(fresh).toContain("no text");
  expect(selectReferences(p, "f")).not.toContain("current");
});
