import { it, expect } from "vitest";
import {
  createProject,
  makeFrame,
  makePage,
  type Project,
} from "../../shared/model";
import { exportScript } from "./exportScript";
import { createFromScript } from "./parseScript";
import { previewImport, applyImport } from "./mergeScript";
import {
  trashEntity,
  restoreEntity,
  purgeTrash,
} from "../projects/trashCommands";
import { transferTextToScript } from "../lettering/letteringCommands";
function fixture() {
  const p = createProject();
  p.styleLocked = true;
  for (const id of ["f1", "f2"]) {
    p.frames[id] = makeFrame({
      id,
      action: "Original",
      composition: "Wide",
      characterIds: [],
      locationIds: [],
      texts: [{ id: `t-${id}`, kind: "dialogue", text: "Hello" }],
    });
    p.assets[id] = {
      id,
      path: `assets/${id}.png`,
      mime: "image/png",
      width: 100,
      height: 100,
    };
    p.frames[id].variants = [
      {
        id: `v-${id}`,
        assetId: id,
        crop: { scale: 1, offsetX: 0, offsetY: 0 },
        lettering: [
          {
            id: `l-${id}`,
            sourceTextId: `t-${id}`,
            kind: "dialogue",
            text: "Hello",
            rect: { x: 0.1, y: 0.1, width: 0.5, height: 0.1 },
            style: p.style.letteringDefaults.dialogue,
          },
        ],
      },
    ];
    p.frames[id].activeVariantId = `v-${id}`;
  }
  p.pages = [makePage("p1", ["f1"]), makePage("p2", ["f2"])];
  p.exchange.lastExported = exportScript(p);
  return p;
}
it("blocks exporting an empty scenario without corrupting exchange state", () => {
  const p = createProject();
  expect(() => exportScript(p)).toThrow();
  expect(p.exchange.lastExported).toBeNull();
});
it("does not silently replace manually created frames on first import", () => {
  const p = fixture();
  p.styleLocked = false;
  const doc = exportScript(p);
  expect(() => createFromScript(p, doc)).toThrow();
  expect(p.frames.f1.variants).toHaveLength(1);
});
it("rejects unknown asset IDs before an import can be applied", () => {
  const p = fixture(),
    doc = exportScript(p);
  doc.story.assetIds = ["absent"];
  expect(() => previewImport(p, doc)).toThrow();
});
it("consumes a response revision so another old reply cannot revert it", () => {
  const p = fixture(),
    doc = exportScript(p);
  doc.pages[0].frames[0].action = "Reply A";
  const next = applyImport(p, previewImport(p, doc), {});
  expect(next.exchange.revision).toBe(1);
  expect(() => previewImport(next, doc)).toThrow("Устаревшая");
});
it("restores a removed page with its deleted children as one object", () => {
  const p = fixture(),
    doc = exportScript(p);
  doc.pages.shift();
  const next = applyImport(p, previewImport(p, doc), {});
  const deleted = next.trash.find((t) => t.kind === "page")!;
  expect(deleted.frames?.map((f) => f.id)).toEqual(["f1"]);
  const restored = restoreEntity(next, deleted.id);
  expect(restored.frames.f1.variants[0].id).toBe("v-f1");
});
it("refuses to overwrite a reused frame ID during restore", () => {
  let p = fixture();
  p = trashEntity(p, "frame", "f1");
  p.frames.f1 = makeFrame({
    id: "f1",
    action: "New",
    composition: "",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  p.pages[0].frameIds = ["f1"];
  expect(() => restoreEntity(p, p.trash[0].id)).toThrow();
  expect(p.frames.f1.action).toBe("New");
});
it("keeps local page order and manually deleted variant lettering on unchanged import", () => {
  const p = fixture(),
    doc = exportScript(p);
  p.pages.reverse();
  p.frames.f1.variants[0].lettering = [];
  const next = applyImport(p, previewImport(p, doc), {});
  expect(next.pages.map((s) => s.id)).toEqual(["p2", "p1"]);
  expect(next.frames.f1.variants[0].lettering).toHaveLength(0);
});
it("promotes a manually added caption into canonical script and links it", () => {
  const p = fixture();
  const t = p.frames.f1.variants[0].lettering[0];
  delete t.sourceTextId;
  t.text = "My caption";
  const next = transferTextToScript(p, "f1", "v-f1", t.id);
  const line = next.frames.f1.texts.find((t) => t.text === "My caption");
  expect(line).toBeDefined();
  expect(next.frames.f1.variants[0].lettering[0].sourceTextId).toBe(line!.id);
});
it("purges unused asset records but preserves assets referenced in other trash", () => {
  let p = fixture();
  p = trashEntity(p, "frame", "f1");
  p = purgeTrash(p, [p.trash[0].id]);
  expect(p.assets.f1).toBeUndefined();
  expect(p.assets.f2).toBeDefined();
});
it("independent archive copies have a fresh comic identity and no exchange history", async () => {
  const { independentArchiveCopy } = await import("../projects/archiveCopy");
  const p = fixture();
  p.exchange.revision = 7;
  const copy = independentArchiveCopy(p);
  expect(copy.id).not.toBe(p.id);
  expect(copy.exchange).toEqual({
    revision: 0,
    lastAccepted: null,
    lastExported: null,
  });
  expect(copy.frames.f1.variants[0].assetId).toBe("f1");
});
