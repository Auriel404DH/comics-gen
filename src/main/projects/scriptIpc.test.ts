import { it, expect, vi, afterEach } from "vitest";
import { mkdtemp, rm, mkdir, writeFile, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const fake = vi.hoisted(() => ({
  data: "",
  handlers: new Map<string, (...args: any[]) => any>(),
}));
vi.mock("electron", () => ({
  app: { getPath: () => fake.data },
  ipcMain: {
    handle: (name: string, handler: (...args: any[]) => any) =>
      fake.handlers.set(name, handler),
  },
}));
import { registerScriptIpc, inspectScript } from "./scriptIpc";
import { repository, activeRoot, setActiveRoot } from "./projectSession";
import { createProject, makePage, makeFrame } from "../../shared/model";
import { exportScript } from "../../features/script/exportScript";
import { createFromScript } from "../../features/script/parseScript";
let root: string;
const oldRoot = process.env.COMIC_TEST_ROOT;
afterEach(async () => {
  if (oldRoot === undefined) delete process.env.COMIC_TEST_ROOT;
  else process.env.COMIC_TEST_ROOT = oldRoot;
  if (root) await rm(root, { recursive: true, force: true });
  fake.handlers.clear();
});
async function setup() {
  root = await mkdtemp(path.join(os.tmpdir(), "comic-script-routing-"));
  fake.data = path.join(root, ".app-data");
  process.env.COMIC_TEST_ROOT = root;
  const source = createProject();
  source.pages = [makePage("p1", ["f1"])];
  source.frames.f1 = makeFrame({
    id: "f1",
    action: "Snow",
    composition: "Wide",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  const doc = exportScript(source);
  delete doc.scenarioId;
  doc.baseExchangeRevision = null;
  const p = createFromScript(createProject(), doc);
  delete p.exchange.scenarioId;
  delete p.exchange.sourceComicId;
  delete p.exchange.lastAccepted!.scenarioId;
  const original = path.join(root, "1");
  await repository.create(original, p);
  setActiveRoot(original);
  registerScriptIpc();
  return { doc, p, original };
}
const invoke = (name: string, ...args: any[]) =>
  fake.handlers.get(name)!(null, ...args);
it("finds legacy script owners and creates an independent project with the same scenario identity", async () => {
  const { doc, p, original } = await setup();
  const inspected = await inspectScript(JSON.stringify(doc));
  expect(inspected.projects.map((p) => p.root)).toEqual([original]);
  expect(inspected.document.scenarioId).toBe(`scenario-${doc.comicId}`);
  const next = await invoke("script:create-project", inspected.document);
  expect(next.id).not.toBe(p.id);
  expect(activeRoot).not.toBe(original);
  expect(next.frames.f1.action).toBe("Snow");
  expect(await repository.load(original)).toEqual(p);
  expect((await repository.load(activeRoot!)).exchange.scenarioId).toBe(
    inspected.document.scenarioId,
  );
  const again = await inspectScript(JSON.stringify(doc));
  expect(again.projects).toHaveLength(2);
});
it("copies referenced images for portability but does not copy existing frame variants", async () => {
  const { doc, p, original } = await setup();
  p.assets.ref = {
    id: "ref",
    path: "assets/ref.png",
    mime: "image/png",
    width: 1,
    height: 1,
  };
  p.story.assetIds = ["ref"];
  p.frames.f1.variants = [
    {
      id: "v1",
      assetId: "ref",
      crop: { scale: 1, offsetX: 0, offsetY: 0 },
      lettering: [],
    },
  ];
  p.revision++;
  await repository.save(original, p);
  await writeFile(path.join(original, "assets/ref.png"), "image bytes");
  doc.story.assetIds = ["ref"];
  const next = await invoke("script:create-project", doc);
  expect(
    await readFile(path.join(activeRoot!, next.assets.ref.path), "utf8"),
  ).toBe("image bytes");
  expect(next.frames.f1.variants).toEqual([]);
});
it("keeps the active project when resources are missing and reports unreadable candidates", async () => {
  const { doc, original } = await setup();
  doc.story.assetIds = ["missing"];
  await expect(invoke("script:create-project", doc)).rejects.toThrow();
  expect(activeRoot).toBe(original);
  await mkdir(path.join(root, "broken"));
  await mkdir(path.join(root, "pictures"));
  await writeFile(path.join(root, "broken", "manifest.json"), "{");
  expect((await inspectScript(JSON.stringify(doc))).errors).toHaveLength(1);
  await expect(invoke("script:inspect", "{")).rejects.toThrow();
});
it("recovers the scenario identity when an old response omits scenarioId after rebinding comicId", async () => {
  const { doc } = await setup();
  const created = await invoke("script:create-project", doc);
  const response = exportScript(created);
  delete response.scenarioId;
  const checked = await inspectScript(JSON.stringify(response));
  expect(checked.document.scenarioId).toBe(created.exchange.scenarioId);
  expect(checked.projects.some((p) => p.id === created.id)).toBe(true);
});
