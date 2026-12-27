import { it, expect } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { exportScript } from "./exportScript";
import { previewImport, applyImport } from "./mergeScript";
function fixture() {
  const p = createProject();
  p.styleLocked = true;
  p.pages = [makePage("p", ["f"])];
  p.frames.f = makeFrame({
    id: "f",
    action: "Old",
    composition: "",
    characterIds: [],
    locationIds: [],
    texts: [{ id: "t", kind: "dialogue", text: "Original" }],
  });
  p.frames.f.variants = [
    {
      id: "v",
      assetId: "a",
      crop: { scale: 1, offsetX: 0, offsetY: 0 },
      lettering: [
        {
          id: "l",
          sourceTextId: "t",
          kind: "dialogue",
          text: "My text",
          rect: { x: 0.1, y: 0.1, width: 0.5, height: 0.1 },
          style: p.style.letteringDefaults.dialogue,
        },
      ],
    },
  ];
  p.frames.f.activeVariantId = "v";
  for (const f of Object.values(p.frames))
    for (const v of f.variants)
      p.assets[v.assetId] = {
        id: v.assetId,
        path: `assets/${v.assetId}.png`,
        mime: "image/png",
        width: 100,
        height: 100,
      };
  return p;
}
it("preserves local variant text by default and rejects a different comic", () => {
  const p = fixture();
  const base = exportScript(p);
  p.exchange.lastExported = structuredClone(base);
  const incoming = structuredClone(base);
  incoming.pages[0].frames[0].texts[0].text = "Incoming";
  const preview = previewImport(p, incoming);
  expect(preview.conflicts.length).toBeGreaterThan(0);
  const next = applyImport(p, preview, {});
  expect(next.frames.f.variants[0].lettering[0].text).toBe("My text");
  expect(next.frames.f.variants[0].assetId).toBe("a");
  expect(() => previewImport(p, { ...incoming, comicId: "other" })).toThrow();
  expect(exportScript(next).variantTextOverrides[0].text).toBe("My text");
});
it("applies returned variant text without changing canonical dialogue or artwork", () => {
  const p = fixture();
  p.exchange.lastExported = exportScript(p);
  const incoming = structuredClone(p.exchange.lastExported);
  incoming.variantTextOverrides[0].text = "Returned variant text";
  const preview = previewImport(p, incoming);
  expect(preview.updates).toContain("f");
  const next = applyImport(p, preview, {});
  expect(next.frames.f.variants[0].lettering[0].text).toBe(
    "Returned variant text",
  );
  expect(next.frames.f.texts[0].text).toBe("Original");
  expect(next.frames.f.variants[0].assetId).toBe("a");
});
it("offers a conflict when returned variant text and local text both changed", () => {
  const p = fixture();
  p.exchange.lastExported = exportScript(p);
  const incoming = structuredClone(p.exchange.lastExported);
  incoming.variantTextOverrides[0].text = "Returned text";
  p.frames.f.variants[0].lettering[0].text = "Local text";
  const preview = previewImport(p, incoming);
  expect(preview.conflicts).toContainEqual(
    expect.objectContaining({
      key: "v.l",
      local: "Local text",
      incoming: "Returned text",
    }),
  );
  expect(
    applyImport(p, preview, {}).frames.f.variants[0].lettering[0].text,
  ).toBe("Local text");
  expect(
    applyImport(p, preview, { "v.l": "incoming" }).frames.f.variants[0]
      .lettering[0].text,
  ).toBe("Returned text");
});
it("imports returned text for lettering that has no canonical sourceTextId", () => {
  const p = fixture();
  delete p.frames.f.variants[0].lettering[0].sourceTextId;
  p.exchange.lastExported = exportScript(p);
  const incoming = structuredClone(p.exchange.lastExported);
  incoming.variantTextOverrides[0].text = "Returned caption";
  const next = applyImport(p, previewImport(p, incoming), {});
  expect(next.frames.f.variants[0].lettering[0].text).toBe("Returned caption");
});
it("keeps variants when a frame moves off a page removed by an incoming script", () => {
  const p = createProject();
  p.styleLocked = true;
  p.pages = [makePage("old", ["f"])];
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
      assetId: "image",
      crop: { scale: 2, offsetX: 4, offsetY: 5 },
      lettering: [],
    },
  ];
  p.frames.f.activeVariantId = "v";
  for (const f of Object.values(p.frames))
    for (const v of f.variants)
      p.assets[v.assetId] = {
        id: v.assetId,
        path: `assets/${v.assetId}.png`,
        mime: "image/png",
        width: 100,
        height: 100,
      };
  const base = exportScript(p);
  p.exchange.lastExported = structuredClone(base);
  const incoming = structuredClone(base);
  incoming.pages[0].id = "new";
  const next = applyImport(p, previewImport(p, incoming), {});
  expect(next.pages[0].id).toBe("new");
  expect(next.frames.f.activeVariantId).toBe("v");
  expect(next.frames.f.variants[0].crop.scale).toBe(2);
});
it("rejects applying an import preview after local changes", () => {
  const p = createProject();
  p.pages = [makePage("page", ["frame"])];
  p.frames.frame = makeFrame({
    id: "frame",
    action: "",
    composition: "",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  const incoming = exportScript(p);
  const preview = previewImport(p, incoming);
  p.revision++;
  expect(() => applyImport(p, preview, {})).toThrow("изменился");
});
