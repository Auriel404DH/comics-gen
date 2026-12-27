import { it, expect } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import {
  suggestLayouts,
  describeShot,
  captureLayout,
  applyLayout,
} from "./suggestLayouts";
import { projectSchema, layoutPresetSchema } from "../../shared/projectSchema";
function fixture(n = 5) {
  const p = createProject();
  const ids = Array.from({ length: n }, (_, i) => `f${i}`);
  p.pages = [makePage("page", ids)];
  ids.forEach(
    (id) =>
      (p.frames[id] = makeFrame({
        id,
        action: "A traveler waits.",
        composition: "Medium shot",
        characterIds: [],
        locationIds: [],
        texts: [],
      })),
  );
  return p;
}
it("proposes valid, distinct compositions for all supported frame counts without mutating content", () => {
  for (let n = 1; n <= 8; n++) {
    const p = fixture(n),
      before = structuredClone(p),
      suggestions = suggestLayouts(p, "page", 5);
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions.length).toBeLessThanOrEqual(4);
    expect(new Set(suggestions.map((s) => JSON.stringify(s.panels))).size).toBe(
      suggestions.length,
    );
    for (const s of suggestions) {
      expect(s.panels).toHaveLength(n);
      expect(layoutPresetSchema.safeParse(s).success).toBe(true);
      expect(projectSchema.safeParse(applyLayout(p, "page", s)).success).toBe(
        true,
      );
    }
    expect(p).toEqual(before);
  }
});
it("uses shot size and dialogue volume and regenerates geometry reproducibly", () => {
  const p = fixture();
  p.frames.f0.composition = "Extreme long shot, wide establishing landscape";
  p.frames.f3.texts = [
    { id: "speech", kind: "dialogue", text: "A long discussion ".repeat(30) },
  ];
  const wide = describeShot(p.frames.f0, 0, 5),
    talk = describeShot(p.frames.f3, 3, 5);
  expect(wide.weight).toBeGreaterThan(describeShot(p.frames.f1, 1, 5).weight);
  expect(talk.weight).toBeGreaterThan(1.5);
  const first = suggestLayouts(p, "page", 1);
  expect(suggestLayouts(p, "page", 1)).toEqual(first);
  expect(suggestLayouts(p, "page", 2).map((s) => s.panels)).not.toEqual(
    first.map((s) => s.panels),
  );
  expect(first[0].reason).toContain("1");
  const plain = suggestLayouts(fixture(), "page", 1);
  expect(first.map((s) => s.panels)).not.toEqual(plain.map((s) => s.panels));
});
it("offers an inset for a detail in the same scene and avoids dialogue or location changes underneath", () => {
  const p = fixture(3);
  p.frames.f0.composition = "Wide shot";
  p.frames.f1.composition = "Close-up of his hands";
  const offered = suggestLayouts(p, "page", 0);
  expect(offered.some((s) => s.name === "Деталь поверх общего плана")).toBe(
    true,
  );
  p.frames.f0.texts = [
    { id: "t", kind: "caption", text: "Narration occupies the image" },
  ];
  expect(
    suggestLayouts(p, "page", 0).some(
      (s) => s.name === "Деталь поверх общего плана",
    ),
  ).toBe(false);
  p.frames.f0.texts = [];
  p.frames.f0.locationIds = ["forest"];
  p.frames.f1.locationIds = ["city"];
  expect(
    suggestLayouts(p, "page", 0).some(
      (s) => s.name === "Деталь поверх общего плана",
    ),
  ).toBe(false);
});
it("saves slot-based grids and reuses them in a different comic without copying script or images", () => {
  const p = fixture(3),
    generated = suggestLayouts(p, "page", 4)[0];
  const arranged = applyLayout(p, "page", generated);
  const preset = captureLayout(arranged, "page", "Favorite");
  expect(preset.panels).toEqual(generated.panels);
  const other = fixture(3);
  other.pages[0].frameIds = ["a", "b", "c"];
  other.frames = {
    a: { ...other.frames.f0, id: "a" },
    b: { ...other.frames.f1, id: "b" },
    c: { ...other.frames.f2, id: "c" },
  };
  const result = applyLayout(other, "page", preset);
  expect(Object.keys(result.pages[0].panelLayouts!)).toEqual(["a", "b", "c"]);
  expect(result.frames).toEqual(other.frames);
  expect(result.assets).toEqual(other.assets);
  result.layoutPresets = [preset];
  expect(
    projectSchema.parse(JSON.parse(JSON.stringify(result))).layoutPresets![0],
  ).toEqual(preset);
  expect(() => applyLayout(fixture(2), "page", preset)).toThrow();
});
it("offers non-rectangular and layered families even without a literal wide/close-up keyword pair", () => {
  const p = fixture(7),
    options = suggestLayouts(p, "page", 3);
  expect(options).toHaveLength(4);
  expect(
    options.some((s) =>
      s.panels.some(
        (panel) => panel.shape === "polygon" && !!panel.points?.length,
      ),
    ),
  ).toBe(true);
  const inset = options.find((s) => s.id.includes("-inside-"))!;
  const overlap = options.find((s) => s.id.includes("-overlap-"))!;
  expect(inset).toBeDefined();
  expect(overlap).toBeDefined();
  for (const candidate of [inset, overlap]) {
    const popup = candidate.panels.find((panel) => panel.zIndex === 7)!;
    const host = candidate.panels.find(
      (panel) =>
        panel !== popup &&
        Math.max(panel.x, popup.x) <
          Math.min(panel.x + panel.width, popup.x + popup.width) &&
        Math.max(panel.y, popup.y) <
          Math.min(panel.y + panel.height, popup.y + popup.height),
    )!;
    expect(host).toBeDefined();
    expect(popup.width * popup.height).toBeLessThanOrEqual(
      host.width * host.height * 0.27,
    );
    expect(
      projectSchema.safeParse(applyLayout(p, "page", candidate)).success,
    ).toBe(true);
  }
  expect(overlap.panels).not.toEqual(inset.panels);
});
it("preserves generated contours through saved grid serialization and scene building", async () => {
  const { buildScene } = await import("../editor/buildScene");
  const p = fixture(4),
    candidate = suggestLayouts(p, "page", 8).find((s) =>
      s.panels.some((panel) => panel.shape === "polygon"),
    )!;
  const arranged = applyLayout(p, "page", candidate),
    preset = captureLayout(arranged, "page", "Cut edges");
  arranged.layoutPresets = [preset];
  const restored = projectSchema.parse(JSON.parse(JSON.stringify(arranged)));
  expect(restored.layoutPresets![0].panels).toEqual(preset.panels);
  expect(
    buildScene(restored, "page", { includeText: false }).panels.some(
      (panel) => !!panel.appearance?.points?.length,
    ),
  ).toBe(true);
});
