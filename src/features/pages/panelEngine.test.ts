import { expect, it } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { projectSchema, panelLayoutSchema } from "../../shared/projectSchema";
import { panelAppearance, updatePanel } from "./panelLayout";
import { panelContour, insidePanel } from "./panelContour";
import { curvedPanelPath } from "./panelPath";
import { borderPreset, borderPoints } from "./panelBorder";
import { panelSafety, geometrySignature } from "./panelSafety";
import { buildPrompt } from "../prompts/buildPrompt";
import { addVariant } from "../frames/variantCommands";
import { confirmCrop, updateCrop, restoreCrop } from "../frames/cropCommands";
import { buildScene } from "../editor/buildScene";
import { purgeTrash } from "../projects/trashCommands";

function fixture() {
  const p = createProject();
  p.pages = [makePage("page", ["f"])];
  p.frames.f = makeFrame({
    id: "f",
    action: "She lifts a lantern.",
    composition: "Side view",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  return p;
}
it("keeps closed curved masks consistent through serialization, hit testing and scene geometry", () => {
  const p = updatePanel(fixture(), "page", "f", {
    shape: "path",
    path: curvedPanelPath(),
  });
  const saved = projectSchema.parse(JSON.parse(JSON.stringify(p)));
  const panel = panelAppearance(saved.pages[0], "f");
  expect(panelContour(panel)!.length).toBeGreaterThan(16);
  expect(insidePanel(panel, 0.5, 0.5)).toBe(true);
  expect(insidePanel(panel, 0.01, 0.01)).toBe(false);
  expect(
    buildScene(saved, "page", { includeText: false }).panels[0].appearance,
  ).toEqual(panel);
  expect(
    panelLayoutSchema.safeParse({
      ...panel,
      path: [
        { op: "M", x: 0, y: 0 },
        { op: "L", x: 1, y: 1 },
      ],
    }).success,
  ).toBe(false);
  expect(
    panelLayoutSchema.safeParse({
      ...panel,
      path: [{ op: "M", x: -1, y: 0 }, { op: "Z" }],
    }).success,
  ).toBe(false);
});
it("makes deterministic border presets independent of the mask, image crop and geometry reference", () => {
  const p = fixture(),
    before = panelAppearance(p.pages[0], "f");
  const patch = borderPreset("rough-ink", 42);
  const after = { ...before, ...patch };
  expect(borderPoints(after)).toEqual(borderPoints(after));
  expect(borderPoints(after)).not.toEqual(
    borderPoints({ ...after, border: { ...after.border!, seed: 43 } }),
  );
  expect(panelContour(after)).toEqual(panelContour(before));
  expect(geometrySignature(p, "f")).toBe(
    geometrySignature(updatePanel(p, "page", "f", patch), "f"),
  );
});
it("places a conservative safe area inside the mask and away from upper panels", () => {
  let p = updatePanel(fixture(), "page", "f", {
    shape: "path",
    path: curvedPanelPath(),
  });
  const own = panelAppearance(p.pages[0], "f");
  p.pages[0].frameIds.push("inset");
  p.frames.inset = makeFrame({ ...p.frames.f, id: "inset" });
  p = updatePanel(p, "page", "inset", {
    x: own.x + own.width * 0.5,
    y: own.y,
    width: own.width * 0.5,
    height: own.height,
    zIndex: 9,
    role: "overlay",
  });
  const safe = panelSafety(p, "f").safeArea!;
  expect(safe.x + safe.width).toBeLessThanOrEqual(own.x + own.width * 0.5);
  expect(safe.width).toBeGreaterThan(0);
  const prompt = buildPrompt(p, "f", "initial", "", []);
  expect(prompt).toContain("Safe area");
  expect(prompt).toContain("portrait");
  expect(prompt).toContain("Do not draw");
});
it("retains previous crop settings and warns through geometry basis after a layout change", () => {
  let p = addVariant(fixture(), "f", {
    id: "a",
    path: "assets/a.png",
    width: 1400,
    height: 900,
    mime: "image/png",
  });
  const original = p.frames.f.variants[0];
  p = updatePanel(p, "page", "f", { width: 500, height: 500 });
  expect(p.frames.f.variants[0].cropBasis).toEqual(original.cropBasis);
  p = confirmCrop(p, "f");
  expect(p.frames.f.variants[0].cropBasis).not.toEqual(original.cropBasis);
  p = updateCrop(p, "f", { scale: 2, offsetX: 30 });
  expect(restoreCrop(p, "f").frames.f.variants[0].crop.scale).toBe(1);
  expect(p.assets.a).toEqual({
    id: "a",
    path: "assets/a.png",
    width: 1400,
    height: 900,
    mime: "image/png",
  });
});
it("records the old geometry before changing a legacy variant that has no crop basis", () => {
  const p = addVariant(fixture(), "f", {
    id: "a",
    path: "assets/a.png",
    width: 100,
    height: 100,
    mime: "image/png",
  });
  const basis = p.frames.f.variants[0].cropBasis;
  delete p.frames.f.variants[0].cropBasis;
  const changed = updatePanel(p, "page", "f", { width: 400 });
  expect(changed.frames.f.variants[0].cropBasis).toBe(basis);
  expect(p.frames.f.variants[0].cropBasis).toBeUndefined();
});
it("retains extra elements and geometry attachments through project validation and trash cleanup", () => {
  let p = addVariant(fixture(), "f", {
    id: "a",
    path: "assets/a.png",
    width: 100,
    height: 100,
    mime: "image/png",
  });
  p.assets.extra = { ...p.assets.a, id: "extra", path: "assets/extra.png" };
  p.assets.guide = {
    ...p.assets.a,
    id: "guide",
    path: "assets/guide.png",
    geometryFor: { frameId: "f", signature: geometrySignature(p, "f") },
  };
  p.frames.f.geometryReferenceId = "guide";
  p.frames.f.variants[0].elements = [
    {
      id: "e",
      assetId: "extra",
      rect: { x: -0.1, y: 0, width: 0.4, height: 0.4 },
      opacity: 1,
      clipToPanel: false,
    },
  ];
  p = projectSchema.parse(JSON.parse(JSON.stringify(p)));
  expect(purgeTrash(p, []).assets.extra).toBeDefined();
  expect(purgeTrash(p, []).assets.guide).toBeDefined();
  expect(
    buildScene(p, "page", { includeText: false }).panels[0].elements,
  ).toHaveLength(1);
});
