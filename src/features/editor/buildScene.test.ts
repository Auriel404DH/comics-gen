import { it, expect } from "vitest";
import { createProject, makePage, makeFrame } from "../../shared/model";
import { buildScene } from "./buildScene";
it("only renders the active variant and excludes all lettering from clean output", () => {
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
  p.assets.a = {
    id: "a",
    path: "assets/a.png",
    mime: "image/png",
    width: 100,
    height: 100,
  };
  p.frames.f.variants = [
    {
      id: "v",
      assetId: "a",
      crop: { scale: 1, offsetX: 0, offsetY: 0 },
      lettering: [
        {
          id: "t",
          kind: "sfx",
          text: "BOOM",
          rect: { x: 0.1, y: 0.1, width: 0.5, height: 0.1 },
          style: p.style.letteringDefaults.sfx,
        },
      ],
    },
  ];
  p.frames.f.activeVariantId = "v";
  expect(
    buildScene(p, "p", { includeText: true }).panels[0].lettering,
  ).toHaveLength(1);
  expect(
    buildScene(p, "p", { includeText: false }).panels[0].lettering,
  ).toHaveLength(0);
  expect(buildScene(p, "p", { includeText: true }).panels[0].asset?.id).toBe(
    "a",
  );
});
