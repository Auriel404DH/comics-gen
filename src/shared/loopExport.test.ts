import { expect, it } from "vitest";
import { planLoopExport } from "./loopExport";
it("quantizes a complete cycle without adding a duplicate endpoint and bounds raw memory", () => {
  const plan = planLoopExport({
    width: 120,
    height: 80,
    fps: 25,
    duration: 1.03,
  });
  expect(plan.frames).toBe(26);
  expect(plan.duration).toBe(1.04);
  expect(plan.delay).toBe(40);
  expect((plan.frames - 1) / plan.fps).toBeLessThan(plan.duration);
  expect(() =>
    planLoopExport({ width: 2048, height: 2048, fps: 50, duration: 60 }),
  ).toThrow();
  expect(() =>
    planLoopExport({ width: 10, height: 10, fps: 30, duration: 1 }),
  ).toThrow();
});
