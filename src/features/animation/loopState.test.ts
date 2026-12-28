import { expect, it } from "vitest";
import { motionAt, particleAt } from "./loopState";
import { loopSchema } from "../../shared/loopSchema";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { projectSchema } from "../../shared/projectSchema";
import { addVariant } from "../frames/variantCommands";
it("repeats motion and particles without changing position or opacity at the seam", () => {
  for (const t of [0, 0.1, 1.5, 3.99]) {
    expect(motionAt(t, 4, 2, 0.3)).toEqual(motionAt(t + 12, 4, 2, 0.3));
    const a = particleAt(t, 4, 42, 3, 1);
    const b = particleAt(t + 12, 4, 42, 3, 1);
    expect(a.x).toBeCloseTo(b.x, 10);
    expect(a.y).toBeCloseTo(b.y, 10);
    expect(a.opacity).toBeCloseTo(b.opacity, 10);
  }
  expect(particleAt(1, 4, 42, 3, 1)).not.toEqual(particleAt(1, 4, 43, 3, 1));
});
it("keeps legacy projects valid and retains loop bindings across new variants", () => {
  let project = createProject();
  project.frames.f = makeFrame({
    id: "f",
    action: "",
    composition: "",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  project.pages = [makePage("page", ["f"])];
  expect(projectSchema.parse(project).frames.f.loop).toBeUndefined();
  const loop = {
    enabled: true,
    duration: 4,
    effects: [
      {
        id: "effect",
        enabled: true,
        kind: "dust" as const,
        intensity: 0.25,
        cycles: 1,
        phase: 0,
        seed: 42,
        variantId: "previous",
        region: { x: 0, y: 0, width: 1, height: 1 },
      },
    ],
  };
  project.frames.f.loop = loop;
  project = addVariant(project, "f", {
    id: "art",
    path: "assets/art.png",
    mime: "image/png",
    width: 100,
    height: 100,
  });
  expect(
    projectSchema.parse(JSON.parse(JSON.stringify(project))).frames.f.loop,
  ).toEqual(loop);
  expect(project.frames.f.activeVariantId).not.toBe("previous");
  for (const patch of [
    { duration: 0 },
    { duration: NaN },
    { effects: [{ ...loop.effects[0], cycles: 1.5 }] },
    {
      effects: [
        { ...loop.effects[0], region: { x: 0.5, y: 0, width: 1, height: 1 } },
      ],
    },
  ]) {
    expect(loopSchema.safeParse({ ...loop, ...patch }).success).toBe(false);
  }
});
it("matches motion velocity across the seam and fades particle wraps to zero", () => {
  const epsilon = 0.0001;
  const before = motionAt(4 - epsilon, 4, 1, 0.2);
  const seam = motionAt(0, 4, 1, 0.2);
  const after = motionAt(epsilon, 4, 1, 0.2);
  expect((seam.wave - before.wave) / epsilon).toBeCloseTo(
    (after.wave - seam.wave) / epsilon,
    3,
  );
  const start = particleAt(0, 4, 42, 3, 1);
  const wrap = (1 - start.y) * 4;
  expect(particleAt(wrap - epsilon, 4, 42, 3, 1).opacity).toBeLessThan(1e-7);
  expect(particleAt(wrap + epsilon, 4, 42, 3, 1).opacity).toBeLessThan(1e-7);
});
