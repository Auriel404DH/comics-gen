import { it, expect } from "vitest";
import { createProject, makeFrame } from "../../shared/model";
import { addVariant, setActiveVariant } from "./variantCommands";
import { coverFit } from "./coverFit";
it("preserves independent versions and clamps crop without empty bands", () => {
  let p = createProject();
  p.frames.f = makeFrame({
    id: "f",
    action: "",
    composition: "",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  p = addVariant(p, "f", {
    id: "a",
    path: "assets/a.png",
    mime: "image/png",
    width: 1000,
    height: 500,
  });
  const v1 = p.frames.f.activeVariantId!;
  p = addVariant(p, "f", {
    id: "b",
    path: "assets/b.png",
    mime: "image/png",
    width: 500,
    height: 1000,
  });
  expect(p.frames.f.variants).toHaveLength(2);
  p = setActiveVariant(p, "f", v1);
  expect(p.frames.f.activeVariantId).toBe(v1);
  const r = coverFit(
    { width: 1000, height: 500 },
    { x: 0, y: 0, width: 300, height: 600 },
    { scale: 1, offsetX: 1e6, offsetY: -1e6 },
  );
  expect(r.width).toBe(1200);
  expect(r.x).toBeLessThanOrEqual(0);
  expect(r.x + r.width).toBeGreaterThanOrEqual(300);
  expect(r.y).toBe(0);
});
