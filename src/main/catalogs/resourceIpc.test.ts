import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  readdir,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { newResource, type ResourceFile } from "../../shared/resourceSchema";
import { createProject } from "../../shared/model";
import { preparePrompt, appendPage } from "../../features/pages/pageWorkflow";
const fake = vi.hoisted(() => ({
  data: "",
  handlers: new Map<string, (...args: any[]) => any>(),
  open: [] as string[],
  save: "",
  response: 0,
}));
vi.mock("electron", () => ({
  app: {
    getPath: () => fake.data,
    getAppPath: () => process.cwd(),
    isPackaged: false,
  },
  ipcMain: {
    handle: (name: string, handler: (...args: any[]) => any) =>
      fake.handlers.set(name, handler),
  },
  dialog: {
    showOpenDialog: async () => ({
      canceled: !fake.open.length,
      filePaths: fake.open,
    }),
    showSaveDialog: async () => ({ canceled: !fake.save, filePath: fake.save }),
    showMessageBox: async () => ({ response: fake.response }),
  },
}));
import { registerStyleIpc } from "../styles/styleRepository";
import { registerResourceIpc } from "./resourceIpc";
import { repository, setActiveRoot } from "../projects/projectSession";
let root: string, project: string;
const invoke = (name: string, ...args: any[]) =>
  fake.handlers.get(name)!(null, ...args);
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "comic-catalog-test-"));
  fake.data = path.join(root, "data");
  fake.open = [];
  fake.save = "";
  fake.response = 0;
  project = path.join(root, "project");
  await repository.create(project, createProject());
  setActiveRoot(project);
  registerStyleIpc();
  registerResourceIpc();
});
afterEach(async () => {
  fake.handlers.clear();
  setActiveRoot("");
  await rm(root, { recursive: true, force: true });
});
async function withImage(file: ResourceFile) {
  const data = await sharp({
    create: { width: 24, height: 32, channels: 3, background: "orange" },
  })
    .png()
    .toBuffer();
  file.images = [
    {
      id: "example",
      dataUrl: `data:image/png;base64,${data.toString("base64")}`,
    },
  ];
  if (file.kind === "style") file.definition.exampleAssetIds = ["example"];
  else file.definition.referenceAssetIds = ["example"];
  return file;
}
it("saves one structured style per JSON, exports references and keeps project snapshots independent", async () => {
  const file = newResource("style", "graphite");
  if (file.kind !== "style") throw Error();
  file.definition.rules!.linework = "Broken graphite strokes";
  const saved = await invoke("resources:save", await withImage(file));
  expect(await readdir(path.join(fake.data, "styles/entries"))).toContain(
    "graphite.json",
  );
  const selected = await invoke("styles:select", "graphite");
  expect(selected.style.rules.linework).toBe("Broken graphite strokes");
  expect(selected.assets[selected.style.exampleAssetIds[0]].height).toBe(32);
  fake.save = path.join(root, "graphite.style.json");
  expect(await invoke("resources:export", "style", "graphite")).toBe(true);
  const exported = JSON.parse(await readFile(fake.save, "utf8"));
  expect(exported.images[0].dataUrl).toMatch(/^data:image\/png;base64,/);
  saved.definition.rules.linework = "Other linework";
  await invoke("resources:save", saved, saved.definition.id);
  fake.response = 1;
  await invoke("resources:delete", "style", "graphite");
  expect(
    (await invoke("resources:list", "style")).some(
      (item: any) => item.id === "graphite",
    ),
  ).toBe(false);
  expect((await repository.load(project)).style.rules!.linework).toBe(
    "Broken graphite strokes",
  );
  fake.open = [fake.save];
  const imported = await invoke("resources:import", "style");
  expect(imported.definition.rules.linework).toBe("Broken graphite strokes");
  expect(imported.definition.exampleAssetIds[0]).not.toBe(
    exported.definition.exampleAssetIds[0],
  );
});
it("copies characters into projects, preserves reference history, and uses structured acting in prompts", async () => {
  const file = newResource("character", "gwen");
  if (file.kind !== "character") throw Error();
  file.definition.name = "Gwen";
  file.definition.accentColor = "#548aca";
  file.definition.appearance!.face = "Small oval face";
  file.definition.acting!.gestures = "Quiet attentive glances";
  await invoke("resources:save", await withImage(file));
  let p = await invoke("characters:select", "gwen");
  expect(p.characterDesigns.gwen.accentColor).toBe("#548aca");
  const page = appendPage(p);
  page.brief = "Gwen looks toward the door. No text.";
  const prompt = preparePrompt(p, page, false, "generate");
  expect(prompt.text).toContain("Quiet attentive glances");
  expect(prompt.assetIds).toContain(
    p.characterDesigns.gwen.referenceAssetIds[0],
  );
  p.revision++;
  await repository.save(project, p);
  const before = p.references.gwen.versions.length;
  p = await invoke("characters:select", "gwen", "gwen");
  expect(p.references.gwen.versions.length).toBe(before);
  fake.response = 1;
  await invoke("resources:delete", "character", "gwen");
  expect(await invoke("resources:list", "character")).toEqual([]);
  const snapshot = await repository.load(project);
  expect(snapshot.characterDesigns!.gwen.appearance!.face).toBe(
    "Small oval face",
  );
  await expect(
    readFile(
      path.join(
        project,
        snapshot.assets[snapshot.characterDesigns!.gwen.referenceAssetIds[0]]
          .path,
      ),
    ),
  ).resolves.toBeDefined();
});
it("migrates the old style list once and never resurrects deleted records", async () => {
  const folder = path.join(fake.data, "styles");
  await mkdir(folder, { recursive: true });
  const file = newResource("style", "old-style");
  await writeFile(
    path.join(folder, "library.json"),
    JSON.stringify([{ style: file.definition, assets: {} }]),
  );
  expect(
    (await invoke("resources:list", "style")).some(
      (item: any) => item.id === "old-style",
    ),
  ).toBe(true);
  fake.response = 1;
  await invoke("resources:delete", "style", "old-style");
  expect(
    (await invoke("resources:list", "style")).some(
      (item: any) => item.id === "old-style",
    ),
  ).toBe(false);
  expect(
    JSON.parse(await readFile(path.join(folder, "library.json"), "utf8"))[0]
      .style.id,
  ).toBe("old-style");
});
it("handles duplicates by explicit copy, replacement or cancellation and validates imported kinds", async () => {
  const file = newResource("character", "sunset");
  await invoke("resources:save", file);
  const source = path.join(root, "sunset.character.json");
  await writeFile(source, JSON.stringify(file));
  fake.open = [source];
  fake.response = 2;
  expect(await invoke("resources:import", "character")).toBeNull();
  fake.response = 0;
  const copy = await invoke("resources:import", "character");
  expect(copy.definition.id).not.toBe("sunset");
  fake.response = 1;
  const replaced = await invoke("resources:import", "character");
  expect(replaced.definition.id).toBe("sunset");
  await expect(invoke("resources:import", "style")).rejects.toThrow("Тип JSON");
  await expect(
    invoke("resources:save", { ...file, schemaVersion: 999 }),
  ).rejects.toThrow();
  await expect(
    invoke("resources:save", {
      ...file,
      definition: { ...file.definition, id: "../escape" },
    }),
  ).rejects.toThrow();
  expect(await invoke("resources:list", "character")).toHaveLength(2);
});
it("rejects incomplete or invalid embedded references before replacing an entry", async () => {
  const file = newResource("style", "safe");
  await invoke("resources:save", file);
  const invalid = structuredClone(file);
  if (invalid.kind !== "style") throw Error();
  invalid.definition.exampleAssetIds = ["missing"];
  await expect(invoke("resources:save", invalid)).rejects.toThrow(
    "В JSON отсутствует",
  );
  invalid.images = [{ id: "missing", dataUrl: "data:image/png;base64,YmFk" }];
  await expect(invoke("resources:save", invalid)).rejects.toThrow();
  expect(
    (await invoke("resources:read", "style", "safe")).definition
      .exampleAssetIds,
  ).toEqual([]);
});

it("hides bundled styles only after confirmation and preserves their project copies", async () => {
  const builtin = (await invoke("resources:list", "style")).find(
    (item: any) => item.builtIn,
  );
  const p = await invoke("styles:select", builtin.id);
  fake.response = 0;
  expect(await invoke("resources:delete", "style", builtin.id)).toBe(false);
  fake.response = 1;
  expect(await invoke("resources:delete", "style", builtin.id)).toBe(true);
  expect(
    (await invoke("resources:list", "style")).some(
      (item: any) => item.id === builtin.id,
    ),
  ).toBe(false);
  expect((await repository.load(project)).style).toEqual(p.style);
});

it("imports the supplied style and character examples without dropping structured fields", async () => {
  for (const [kind, name] of [
    ["style", "graphite-accent.style.json"],
    ["character", "example.character.json"],
  ] as const) {
    fake.open = [path.join(process.cwd(), "docs/formats", name)];
    const result = await invoke("resources:import", kind);
    expect(result.kind).toBe(kind);
    expect(
      (await invoke("resources:read", kind, result.definition.id)).definition,
    ).toEqual(result.definition);
  }
});
