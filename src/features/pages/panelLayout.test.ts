import { it, expect } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { layoutPage } from "./geometry";
import {
  makeCustom,
  updatePanel,
  panelOrder,
  movePanelLayer,
  insetPanel,
  hitPanel,
} from "./panelLayout";
import { addFrame, moveFrame, applyTemplate } from "./pageCommands";
import { trashEntity, restoreEntity } from "../projects/trashCommands";
import { buildScene } from "../editor/buildScene";
import { planExport } from "../export/exportPlan";
import { projectSchema } from "../../shared/projectSchema";
function fixture(n = 3) {
  const p = createProject();
  const ids = Array.from({ length: n }, (_, i) => `f${i}`);
  p.pages = [makePage("page", ids)];
  ids.forEach(
    (id) =>
      (p.frames[id] = makeFrame({
        id,
        action: "",
        composition: "",
        characterIds: [],
        locationIds: [],
        texts: [],
      })),
  );
  return p;
}
it("keeps all preset frame rectangles on the page for one through eight frames", () => {
  for (let n = 1; n <= 8; n++)
    for (const type of ["grid", "hero", "cinema", "focus", "inset"]) {
      const p = fixture(n);
      p.pages[0].templateId = `${type}-${n}`;
      const rects = layoutPage(p.pages[0]);
      expect(rects.size).toBe(n);
      for (const r of rects.values()) {
        expect(r.width).toBeGreaterThan(0);
        expect(r.height).toBeGreaterThan(0);
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.y).toBeGreaterThanOrEqual(0);
        expect(r.x + r.width).toBeLessThanOrEqual(1080.001);
        expect(r.y + r.height).toBeLessThanOrEqual(1920.001);
      }
    }
});
it("switches to manual composition without moving any preset panels", () => {
  const p = fixture(7);
  p.pages[0].templateId = "hero-7";
  const before = layoutPage(p.pages[0]);
  makeCustom(p.pages[0]);
  for (const [id, r] of before) {
    const actual = layoutPage(p.pages[0]).get(id)!;
    expect({
      x: actual.x,
      y: actual.y,
      width: actual.width,
      height: actual.height,
    }).toEqual(r);
  }
});
it("changes layer order independently of narrative order and hits the topmost overlapping shape", () => {
  let p = fixture(2);
  p = updatePanel(p, "page", "f0", { x: 100, y: 100, width: 700, height: 700 });
  p = updatePanel(p, "page", "f1", {
    x: 200,
    y: 200,
    width: 200,
    height: 200,
    shape: "ellipse",
  });
  expect(hitPanel(p.pages[0], 300, 300)).toBe("f1");
  expect(hitPanel(p.pages[0], 201, 201)).toBe("f0");
  p = movePanelLayer(p, "page", "f1", "back");
  expect(panelOrder(p.pages[0])).toEqual(["f1", "f0"]);
  expect(p.pages[0].frameIds).toEqual(["f0", "f1"]);
  expect(hitPanel(p.pages[0], 300, 300)).toBe("f0");
});
it("creates a bordered inset and clamps manual rectangles to the page", () => {
  let p = insetPanel(fixture(), "page", "f2");
  const base = layoutPage(p.pages[0]).get("f0")!,
    small = layoutPage(p.pages[0]).get("f2")!;
  expect(small.width).toBeLessThan(base.width);
  expect(small.x).toBeGreaterThan(base.x);
  expect(panelOrder(p.pages[0]).at(-1)).toBe("f2");
  expect(p.pages[0].panelLayouts!.f2.borderWidth).toBe(10);
  p = updatePanel(p, "page", "f2", {
    x: -100,
    y: 3000,
    width: 5000,
    height: 5000,
  });
  expect(p.pages[0].panelLayouts!.f2).toMatchObject({
    x: 0,
    y: 0,
    width: 1080,
    height: 1920,
  });
  expect(projectSchema.safeParse(p).success).toBe(true);
});
it("preserves composition when adding, reordering, deleting and restoring frames", () => {
  let p = updatePanel(fixture(), "page", "f1", {
    x: 120,
    y: 220,
    width: 300,
    height: 400,
    shape: "slant",
    borderWidth: 8,
  });
  const original = structuredClone(p.pages[0].panelLayouts!.f1);
  p = addFrame(p, "page", 3);
  expect(p.pages[0].layoutNeedsAdaptation).toBe(true);
  p = moveFrame(p, "f1", "page", 0);
  expect(p.pages[0].panelLayouts!.f1).toEqual(original);
  expect(p.pages[0].templateId).toBe("custom");
  p = trashEntity(p, "frame", "f1");
  p = restoreEntity(p, p.trash[0].id);
  expect(p.pages[0].panelLayouts!.f1).toEqual(original);
  expect(layoutPage(p.pages[0]).get("f1")).toMatchObject({
    x: original.x,
    y: original.y,
    width: original.width,
    height: original.height,
  });
  expect(
    projectSchema.parse(JSON.parse(JSON.stringify(p))).pages[0].panelLayouts!
      .f1,
  ).toEqual(original);
});
it("keeps an explicit adaptation warning through save/load until a layout is chosen", () => {
  const p = updatePanel(fixture(2), "page", "f0", { borderWidth: 8 });
  const next = addFrame(p, "page", 2);
  expect(
    projectSchema.parse(JSON.parse(JSON.stringify(next))).pages[0]
      .layoutNeedsAdaptation,
  ).toBe(true);
  expect(
    applyTemplate(next, "page", "grid-3").pages[0].layoutNeedsAdaptation,
  ).toBeUndefined();
});
it("marks both custom pages when moving a frame between them", () => {
  const p = fixture(2);
  p.pages = [makePage("page", ["f0"]), makePage("target", ["f1"])];
  p.pages.forEach(makeCustom);
  const next = moveFrame(p, "f0", "target", 1);
  expect(next.pages.map((p) => p.layoutNeedsAdaptation)).toEqual([true, true]);
});
it("uses the same layer order and geometry in exported scenes and isolates each frame export", () => {
  let p = insetPanel(fixture(), "page", "f1");
  p = updatePanel(p, "page", "f1", { shape: "slant", borderColor: "#ff0000" });
  const scene = buildScene(p, "page", { includeText: true });
  expect(scene.panels.at(-1)?.frameId).toBe("f1");
  expect(scene.panels.at(-1)?.appearance?.shape).toBe("slant");
  const jobs = planExport(p, { scope: "all", height: 1920, text: "without" });
  expect(jobs[0].frameId).toBeUndefined();
  const frameJob = jobs.find((j) => j.frameId === "f1")!;
  expect(frameJob.region.width).toBeCloseTo(
    Math.round(layoutPage(p.pages[0]).get("f1")!.width),
    0,
  );
  const isolated = buildScene(p, "page", {
    includeText: false,
    frameId: frameJob.frameId,
  });
  expect(isolated.panels.map((f) => f.frameId)).toEqual(["f1"]);
});
it("routes drops through the visible part of slanted panels and restores preset layouts explicitly", () => {
  let p = updatePanel(fixture(2), "page", "f1", {
    x: 100,
    y: 100,
    width: 200,
    height: 200,
    shape: "slant",
  });
  expect(hitPanel(p.pages[0], 101, 101)).not.toBe("f1");
  expect(hitPanel(p.pages[0], 200, 200)).toBe("f1");
  p = applyTemplate(p, "page", "cinema-2");
  expect(p.pages[0].panelLayouts).toBeUndefined();
  expect(layoutPage(p.pages[0]).get("f0")!.width).toBe(1016);
});
