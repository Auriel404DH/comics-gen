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
  p.assets.current = {
    id: "current",
    path: "assets/current.png",
    mime: "image/png",
    width: 100,
    height: 100,
  };
  p.pages = [makePage("page", ["f"])];
  return p;
}
it("distinguishes refine from fresh and reserves global setting for full context", () => {
  const p = fixture();
  expect(buildPrompt(p, "f", "refine", "More light", [])).toContain(
    "Reference 1 — previous-variant",
  );
  const fresh = buildPrompt(p, "f", "fresh", "", []);
  expect(fresh).not.toContain("current");
  expect(fresh).not.toContain("Mars");
  expect(
    buildPrompt(p, "f", "fresh", "", [], { detail: "full-context" }),
  ).toContain("Mars");
  expect(fresh).toContain("Open the hatch");
  expect(fresh).toContain("no text");
  expect(selectReferences(p, "f")).not.toContain("current");
});
it("keeps a manually selected current image in fresh while avoiding an edit instruction", () => {
  const prompt = buildPrompt(fixture(), "f", "fresh", "", ["current"]);
  expect(prompt).toContain("Reference 1 — continuity");
  expect(prompt).not.toContain("previous-variant");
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

it("keeps important content inside the actual contour and the square-source cover crop", () => {
  const p = fixture();
  p.pages[0].templateId = "custom";
  p.pages[0].panelLayouts = {
    f: {
      x: 32,
      y: 80,
      width: 600,
      height: 300,
      shape: "polygon",
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 0.3 },
      ],
      borderWidth: 0,
      borderColor: "#ffffff",
      zIndex: 0,
    },
  };
  for (const mode of ["initial", "fresh", "refine"] as const) {
    const prompt = buildPrompt(p, "f", mode, "", []);
    expect(prompt).toContain("Visible contour: [[0,0],[1,0],[1,1],[0,0.3]]");
    expect(prompt).toContain(
      'Square-source visible crop: {"x":0,"y":0.25,"width":1,"height":0.5}',
    );
    expect(prompt).toContain("Square-source safe area:");
    expect(prompt).toContain("expendable background only");
    expect(prompt).toContain("faces, active hands, weapons");
    expect(prompt).toContain("do not draw blank wedges");
  }
});

it("accounts for portrait square crops and overlapping foreground panels", () => {
  const p = fixture();
  p.pages[0].templateId = "custom";
  p.pages[0].frameIds.push("front");
  p.pages[0].panelLayouts = {
    f: {
      x: 32,
      y: 32,
      width: 300,
      height: 600,
      shape: "rectangle",
      borderWidth: 0,
      borderColor: "#ffffff",
      zIndex: 0,
    },
    front: {
      x: 32,
      y: 500,
      width: 300,
      height: 132,
      shape: "rectangle",
      borderWidth: 0,
      borderColor: "#ffffff",
      zIndex: 1,
    },
  };
  const prompt = buildPrompt(p, "f", "initial", "", []);
  expect(prompt).toContain(
    'Square-source visible crop: {"x":0.25,"y":0,"width":0.5,"height":1}',
  );
  expect(prompt).toContain("Foreground occlusion 1:");
});
