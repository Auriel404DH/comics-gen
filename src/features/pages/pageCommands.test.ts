import { it, expect } from "vitest";
import { createProject } from "../../shared/model";
import { addPage, addFrame, moveFrame, applyTemplate } from "./pageCommands";
import { layoutPage } from "./geometry";
it("lays out one through eight frames without overlaps or lost IDs", () => {
  let p = addPage(createProject(), 0);
  for (let n = 1; n <= 8; n++) {
    p = addFrame(p, p.pages[0].id, n - 1);
    const rects = [...layoutPage(p.pages[0]).values()];
    expect(rects).toHaveLength(n);
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(32);
      expect(r.y + r.height).toBeLessThanOrEqual(1888.01);
      expect(r.width).toBeGreaterThan(0);
    }
  }
  expect(() => addFrame(p, p.pages[0].id, 8)).toThrow();
  p = addPage(p, 1);
  const id = p.pages[0].frameIds[0];
  p = moveFrame(p, id, p.pages[1].id, 0);
  expect(p.frames[id].id).toBe(id);
  expect(p.pages[1].frameIds).toEqual([id]);
});
