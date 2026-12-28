import { expect, it } from "vitest";
import {
  createProject,
  makeFrame,
  makePage,
  type PanelLayout,
} from "../../shared/model";
import { projectSchema } from "../../shared/projectSchema";
import { describeShot, suggestLayouts, applyLayout } from "./suggestLayouts";
import { validateLayout, unionArea } from "./layoutValidation";
import { restorePreviousLayout } from "./layoutHistory";
import { setPanelLocked } from "./layoutLocks";
import { panelAppearance } from "./panelLayout";

const rect = (
  x: number,
  y: number,
  width: number,
  height: number,
): PanelLayout => ({
  x,
  y,
  width,
  height,
  shape: "rectangle",
  borderWidth: 0,
  borderColor: "#fff",
  zIndex: 0,
});
function fixture(n = 4) {
  const p = createProject();
  p.pages = [
    makePage(
      "page",
      Array.from({ length: n }, (_, i) => `f${i}`),
    ),
  ];
  for (const id of p.pages[0].frameIds)
    p.frames[id] = makeFrame({
      id,
      action: "Waits.",
      composition: "Medium view",
      characterIds: [],
      locationIds: [],
      texts: [],
    });
  return p;
}
it("uses explicit narrative characteristics before legacy keyword hints", () => {
  const p = fixture();
  p.frames.f0.composition = "wide landscape";
  Object.assign(p.frames.f0, {
    shotType: "close-up",
    panelRole: "detail",
    preferredAspectRatio: 0.6,
    narrativeImportance: "low",
    pacing: "fast",
  });
  const shot = describeShot(p.frames.f0, 0, 4);
  expect(shot.aspect).toBe(0.6);
  expect(shot.detail).toBe(true);
  expect(shot.wide).toBe(false);
  Object.assign(p.frames.f1, {
    narrativeImportance: "high",
    emotionalIntensity: "high",
    panelRole: "reveal",
  });
  expect(describeShot(p.frames.f1, 1, 4).weight).toBeGreaterThan(shot.weight);
});
it("measures the union rather than counting a duplicate panel twice", () => {
  const root = { x: 0, y: 0, width: 1000, height: 1000 };
  const half = rect(0, 0, 500, 1000);
  expect(unionArea([half, half], root)).toBeCloseTo(500000, 3);
  const invalid = validateLayout([half, half], root, 0);
  expect(invalid.valid).toBe(false);
  expect(invalid.issues).toContain("coverage");
  expect(invalid.issues).toContain("overlap");
  expect(validateLayout([half, rect(500, 0, 500, 1000)], root, 0).valid).toBe(
    true,
  );
  expect(
    validateLayout([half, rect(540, 0, 460, 1000)], root, 20).issues,
  ).toContain("coverage");
});
it("validates diverse, reproducible options for 1–8 panels including a real choice for a single panel", () => {
  for (let n = 1; n <= 8; n++) {
    const p = fixture(n);
    const options = suggestLayouts(p, "page", 8);
    expect(options.length).toBeGreaterThanOrEqual(2);
    expect(suggestLayouts(p, "page", 8)).toEqual(options);
    for (const option of options) {
      const m = option.margin;
      expect(
        validateLayout(
          option.panels,
          { x: m, y: m, width: 1080 - m * 2, height: 1920 - m * 2 },
          option.gutter,
        ).valid,
      ).toBe(true);
    }
  }
});
it("respects explicit inset and overlap prohibitions", () => {
  const p = fixture();
  for (const f of Object.values(p.frames))
    Object.assign(f, { insetSuitability: false, overlapSuitability: false });
  expect(
    suggestLayouts(p, "page").some((s) => /-inside-|-overlap-/.test(s.id)),
  ).toBe(false);
});
it("preserves locked geometry while regenerating the remaining areas and persists undo history", () => {
  const p = fixture(3);
  const initial = suggestLayouts(p, "page", 0, false).find((s) =>
    s.panels.every((r) => r.width > 1000),
  )!;
  const arranged = applyLayout(p, "page", initial);
  arranged.assets.art = {
    id: "art",
    path: "assets/art.png",
    mime: "image/png",
    width: 100,
    height: 100,
  };
  arranged.frames.f0.variants = [
    {
      id: "v",
      assetId: "art",
      crop: { scale: 2, offsetX: 0.2, offsetY: -0.1 },
      lettering: [],
    },
  ];
  arranged.frames.f0.activeVariantId = "v";
  const locked = setPanelLocked(arranged, "page", "f0", true);
  const before = panelAppearance(locked.pages[0], "f0");
  const alternatives = suggestLayouts(locked, "page", 11);
  expect(alternatives.length).toBeGreaterThan(0);
  expect(
    alternatives.some(
      (s) =>
        JSON.stringify(s.panels.slice(1)) !==
        JSON.stringify(
          locked.pages[0].frameIds
            .slice(1)
            .map((id) => panelAppearance(locked.pages[0], id)),
        ),
    ),
  ).toBe(true);
  for (const option of alternatives) expect(option.panels[0]).toEqual(before);
  const next = applyLayout(locked, "page", alternatives[0]);
  const content = structuredClone(next.frames);
  // Panel Engine adds the known previous geometry for legacy crop settings.
  expect(content.f0.variants[0].cropBasis).toBeDefined();
  delete content.f0.variants[0].cropBasis;
  expect(content).toEqual(arranged.frames);
  const saved = projectSchema.parse(JSON.parse(JSON.stringify(next)));
  const restored = restorePreviousLayout(saved, "page");
  expect(
    restored.pages[0].frameIds.map((id) =>
      panelAppearance(restored.pages[0], id),
    ),
  ).toEqual(
    locked.pages[0].frameIds.map((id) => panelAppearance(locked.pages[0], id)),
  );
  expect(restored.pages[0].lockedFrameIds).toEqual(["f0"]);
});
it("keeps a valid choice across seeds, narrative hints and spacious gutters for every panel count", () => {
  for (let n = 2; n <= 8; n++)
    for (const seed of [0, 3, 11]) {
      const p = fixture(n);
      p.pages[0].margin = 120;
      p.pages[0].gutter = 80;
      p.pages[0].frameIds.forEach((id, i) =>
        Object.assign(p.frames[id], {
          narrativeImportance: i === 1 ? "high" : "low",
          pacing: i % 2 ? "slow" : "fast",
          preferredAspectRatio: i % 2 ? 0.6 : 2.2,
        }),
      );
      const options = suggestLayouts(p, "page", seed);
      expect(options.length).toBeGreaterThan(0);
      for (const option of options) {
        const m = option.margin;
        expect(
          validateLayout(
            option.panels,
            { x: m, y: m, width: 1080 - m * 2, height: 1920 - m * 2 },
            option.gutter,
          ).valid,
        ).toBe(true);
      }
    }
});
it("rejects crossing and degenerate contours and detects narrow uncovered slits", () => {
  const root = { x: 0, y: 0, width: 1000, height: 1000 };
  const crossing = {
    ...rect(0, 0, 1000, 1000),
    shape: "polygon" as const,
    points: [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
      { x: 1, y: 0 },
    ],
  };
  expect(validateLayout([crossing], root, 0).issues).toContain("geometry");
  const repeated = {
    ...crossing,
    points: [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ],
  };
  expect(validateLayout([repeated], root, 0).issues).toContain("geometry");
  expect(
    validateLayout([rect(0, 0, 500, 1000), rect(501, 0, 499, 1000)], root, 0)
      .issues,
  ).toContain("coverage");
});
