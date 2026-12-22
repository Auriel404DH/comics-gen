import { it, expect } from "vitest";
import { createProject, makePage, makeFrame } from "../../shared/model";
import { planExport } from "./exportPlan";
it("plans both text modes with stable names and exact 4K geometry", () => {
  const p = createProject();
  p.pages = [makePage("p", ["f"])];
  p.frames.f = makeFrame({
    id: "f",
    action: "",
    composition: "",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  const jobs = planExport(p, { scope: "all", height: 3840, text: "both" });
  expect(jobs).toHaveLength(4);
  expect(jobs[0].filename).toBe("pages/with-text/page-01.png");
  expect(jobs[0].width).toBe(2160);
  expect(jobs[0].height).toBe(3840);
  expect(
    jobs.find((j) => j.filename === "frames/without-text/page-01-frame-01.png")
      ?.includeText,
  ).toBe(false);
});
