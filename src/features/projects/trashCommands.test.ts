import { it, expect } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { trashEntity, restoreEntity } from "./trashCommands";
it("restores a page with all frame variants", () => {
  const p = createProject();
  p.pages = [makePage("p", ["f"])];
  p.frames.f = makeFrame({
    id: "f",
    action: "A",
    composition: "",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  p.frames.f.variants = [
    {
      id: "v",
      assetId: "a",
      crop: { scale: 2, offsetX: 1, offsetY: 2 },
      lettering: [],
    },
  ];
  const removed = trashEntity(p, "page", "p");
  expect(removed.pages).toHaveLength(0);
  expect(removed.frames.f).toBeUndefined();
  const restored = restoreEntity(removed, removed.trash[0].id);
  expect(restored.pages[0].id).toBe("p");
  expect(restored.frames.f.variants[0].crop.scale).toBe(2);
});
