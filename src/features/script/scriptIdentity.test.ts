import { it, expect } from "vitest";
import {
  createProject,
  makeFrame,
  makePage,
  type ScriptDocument,
} from "../../shared/model";
import { createFromScript, parseScript } from "./parseScript";
import { exportScript } from "./exportScript";
import { scenarioId, usesScript, prepareScriptUpdate } from "./scriptIdentity";
import { previewImport, applyImport } from "./mergeScript";
function script(): ScriptDocument {
  const p = createProject();
  p.pages = [makePage("page-1", ["frame-1"])];
  p.frames["frame-1"] = makeFrame({
    id: "frame-1",
    action: "Snow",
    composition: "Wide",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  const doc = exportScript(p);
  delete doc.scenarioId;
  doc.baseExchangeRevision = null;
  return doc;
}
it("assigns stable identity to legacy files and preserves it when binding and exporting", () => {
  const doc = script(),
    p = createFromScript(createProject(), doc);
  expect(scenarioId(doc)).toBe(scenarioId(structuredClone(doc)));
  expect(p.exchange.scenarioId).toBe(scenarioId(doc));
  expect(p.exchange.sourceComicId).toBe(doc.comicId);
  expect(exportScript(p).scenarioId).toBe(scenarioId(doc));
  expect(usesScript(p, doc)).toBe(true);
  expect(parseScript(JSON.stringify(exportScript(p))).ok).toBe(true);
});
it("recognizes old imports whose comicId was replaced, independently of mutable story or style prose", () => {
  const doc = script(),
    p = createFromScript(createProject(), doc);
  delete p.exchange.scenarioId;
  delete p.exchange.sourceComicId;
  delete p.exchange.lastAccepted!.scenarioId;
  p.exchange.lastAccepted!.story.title = "Renamed";
  const revised = structuredClone(doc);
  revised.style.description = "New silhouette style";
  expect(usesScript(p, revised)).toBe(true);
  revised.pages[0].frames[0].id = "different-frame";
  expect(usesScript(p, revised)).toBe(false);
});
it("previews a reused standalone file after warning while preserving variants and local edits", () => {
  const doc = script(),
    p = createFromScript(createProject(), doc);
  p.story.title = "My title";
  p.assets.image = {
    id: "image",
    path: "assets/image.png",
    mime: "image/png",
    width: 1,
    height: 1,
  };
  p.frames["frame-1"].variants = [
    {
      id: "variant",
      assetId: "image",
      crop: { scale: 1, offsetX: 0, offsetY: 0 },
      lettering: [],
    },
  ];
  const prepared = prepareScriptUpdate(p, {
    ...doc,
    scenarioId: scenarioId(doc),
  });
  const next = applyImport(p, previewImport(p, prepared), {});
  expect(next.frames["frame-1"].variants).toHaveLength(1);
  expect(next.story.title).toBe("My title");
  expect(next.exchange.scenarioId).toBe(scenarioId(doc));
});
it("does not rebind responses from another comic or explicit unrelated scenario IDs", () => {
  const doc = script(),
    p = createFromScript(createProject(), doc);
  const response = { ...doc, baseExchangeRevision: 4 };
  expect(prepareScriptUpdate(p, response).comicId).toBe(doc.comicId);
  expect(() => previewImport(p, prepareScriptUpdate(p, response))).toThrow();
  const other = {
    ...doc,
    scenarioId: "unrelated",
    comicId: p.id,
    baseExchangeRevision: 0,
  };
  expect(usesScript(p, other)).toBe(false);
  expect(() => previewImport(p, other)).toThrow();
});
