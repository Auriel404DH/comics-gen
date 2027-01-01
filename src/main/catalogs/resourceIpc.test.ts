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

it("versions styles, retains historical images, restores as a new version and protects project snapshots", async () => {
  const file = await withImage(newResource("style", "versioned"));
  if (file.kind !== "style") throw Error("Expected style");
  file.definition.referenceNotes = {
    example: {
      role: "faces",
      take: "Soft pencil eyes",
      ignore: "Character identity",
      status: "primary",
    },
  };
  const first = await invoke("resources:save", file);
  expect(first.definition.version.number).toBe(1);
  const referenceId = first.definition.exampleAssetIds[0];
  expect(first.definition.referenceNotes[referenceId].take).toBe(
    "Soft pencil eyes",
  );
  const projectSnapshot = await invoke("styles:select", "versioned");
  const changed = structuredClone(first);
  changed.definition.description = "Less polished, broken lines";
  changed.definition.exampleAssetIds = [];
  changed.definition.referenceNotes = {};
  changed.images = [];
  const second = await invoke(
    "resources:save",
    changed,
    "versioned",
    "Simplify",
  );
  expect(second.definition.version.number).toBe(2);
  expect(
    (await invoke("styles:history", "versioned")).map(
      (item: any) => item.number,
    ),
  ).toEqual([1, 2]);
  const historical = await invoke(
    "styles:read-version",
    "versioned",
    first.definition.version.id,
  );
  expect(historical.images).toEqual(first.images);
  expect((await repository.load(project)).style).toEqual(projectSnapshot.style);
  expect(
    await invoke(
      "styles:restore-version",
      "versioned",
      first.definition.version.id,
    ),
  ).toBeNull();
  fake.response = 1;
  const restored = await invoke(
    "styles:restore-version",
    "versioned",
    first.definition.version.id,
  );
  expect(restored.definition.version.number).toBe(3);
  expect(restored.definition.version.id).not.toBe(first.definition.version.id);
  expect(restored.images).toEqual(first.images);
  await expect(invoke("resources:save", first, "versioned")).rejects.toThrow();
  expect(await readdir(path.join(fake.data, "styles/assets"))).toContain(
    `${referenceId}.png`,
  );
});
it("migrates an unversioned style without losing its original definition", async () => {
  await invoke("resources:list", "style");
  const legacy = newResource("style", "legacy-style");
  await writeFile(
    path.join(fake.data, "styles/entries/legacy-style.json"),
    JSON.stringify({ style: legacy.definition, assets: {} }),
  );
  const loaded = await invoke("resources:read", "style", "legacy-style");
  loaded.definition.description = "Updated legacy rules";
  const result = await invoke("resources:save", loaded, "legacy-style");
  expect(result.definition.version.number).toBe(2);
  const history = await invoke("styles:history", "legacy-style");
  expect(history).toHaveLength(2);
  expect(
    (await invoke("styles:read-version", "legacy-style", history[0].id))
      .definition.description,
  ).toBe(legacy.definition.description);
});
it("exports an evolution packet with only active PNGs and previews chat JSON without writing a version", async () => {
  const initial = await withImage(newResource("style", "evolution"));
  if (initial.kind !== "style") throw Error("Expected style");
  initial.images.push({ ...initial.images[0], id: "archive" });
  initial.definition.exampleAssetIds.push("archive");
  initial.definition.referenceNotes = {
    archive: { role: "color", take: "", ignore: "", status: "archived" },
  };
  const saved = await invoke("resources:save", initial);
  fake.save = path.join(root, "packet.json");
  expect(
    await invoke("styles:evolution-export", saved, "Clarify pencil faces"),
  ).toBe(true);
  const prompt = await readFile(path.join(root, "packet.prompt.txt"), "utf8");
  expect(prompt).toContain("Clarify pencil faces");
  const folder = (await readdir(root)).find((name) =>
    name.startsWith("packet-references-"),
  )!;
  expect(await readdir(path.join(root, folder))).toEqual([
    `${saved.definition.exampleAssetIds[0]}.png`,
  ]);
  expect(JSON.parse(await readFile(fake.save, "utf8")).images).toHaveLength(2);
  const incoming = {
    schemaVersion: 1,
    kind: "style",
    definition: { ...saved.definition, description: "Updated by chat" },
  };
  fake.open = [path.join(root, "chat-result.json")];
  await writeFile(fake.open[0], JSON.stringify(incoming));
  const preview = await invoke("styles:evolution-import", saved);
  expect(preview.definition.description).toBe("Updated by chat");
  expect(preview.images).toEqual(saved.images);
  expect(
    (await invoke("resources:read", "style", "evolution")).definition
      .description,
  ).toBe(saved.definition.description);
  expect(await invoke("styles:history", "evolution")).toHaveLength(1);
  const updated = await invoke("resources:save", preview, "evolution");
  expect(updated.definition.version.number).toBe(2);
});
it("adds several references without modifying text rules", async () => {
  const file = await withImage(newResource("style", "multi-reference"));
  if (file.kind !== "style") throw Error("Expected style");
  fake.open = [path.join(root, "one.png"), path.join(root, "two.png")];
  for (const filename of fake.open)
    await writeFile(
      filename,
      Buffer.from(file.images[0].dataUrl.split(",")[1], "base64"),
    );
  const updated = await invoke("resources:example", file);
  expect(updated.images).toHaveLength(3);
  expect(updated.definition.description).toBe(file.definition.description);
  expect(updated.definition.rules).toEqual(file.definition.rules);
});

it("serializes competing saves and rejects a stale style version", async () => {
  const first = await invoke(
    "resources:save",
    newResource("style", "concurrent"),
  );
  const left = structuredClone(first),
    right = structuredClone(first);
  left.definition.description = "Left change";
  right.definition.description = "Right change";
  const results = await Promise.allSettled([
    invoke("resources:save", left, "concurrent"),
    invoke("resources:save", right, "concurrent"),
  ]);
  expect(
    results.filter((result) => result.status === "fulfilled"),
  ).toHaveLength(1);
  expect(results.filter((result) => result.status === "rejected")).toHaveLength(
    1,
  );
  expect(await invoke("styles:history", "concurrent")).toHaveLength(2);
});

it("stores styled character references, exports and updates one variant, and preserves project snapshots after deletion", async () => {
  const file = await withImage(newResource("character", "styled-sunset"));
  if (file.kind !== "character") throw Error("Expected character");
  file.definition.referenceAssetIds = [];
  file.definition.description = "Common Sunset identity";
  const p = await repository.load(project);
  file.definition.styleVariants = [
    {
      id: "style-one",
      styleId: p.style.id,
      styleName: p.style.name,
      description: "Pencil Sunset",
      referenceAssetIds: ["example"],
      continuityRules: [],
      negativeRules: [],
    },
    {
      id: "style-two",
      styleId: "different-style",
      styleName: "Other style",
      description: "Other Sunset",
      referenceAssetIds: ["other"],
      continuityRules: [],
      negativeRules: [],
    },
  ];
  file.images.push({ ...file.images[0], id: "other" });
  const saved = await invoke("resources:save", file);
  expect(saved.images).toHaveLength(2);
  const selected = await invoke("characters:select", "styled-sunset");
  expect(selected.references["styled-sunset"].versions[0].assetId).toBe(
    saved.definition.styleVariants[0].referenceAssetIds[0],
  );
  expect(selected.references["styled-sunset"].versions[0].styleId).toBe(
    p.style.id,
  );
  await invoke("resources:save", newResource("style", "different-style"));
  const switched = await invoke("styles:select", "different-style");
  expect(
    switched.references["styled-sunset"].versions.find(
      (version: any) =>
        version.id === switched.references["styled-sunset"].activeVersionId,
    ).assetId,
  ).toBe(saved.definition.styleVariants[1].referenceAssetIds[0]);
  fake.save = path.join(root, "variant.character.json");
  await invoke("characters:variant-export", saved, "style-one");
  const exported = JSON.parse(await readFile(fake.save, "utf8"));
  expect(exported.definition.styleVariants).toHaveLength(1);
  expect(exported.images).toHaveLength(1);
  exported.definition.description = "Attempt to overwrite common identity";
  exported.definition.styleVariants[0].description = "Updated pencil Sunset";
  delete exported.images;
  await writeFile(fake.save, JSON.stringify(exported));
  fake.open = [fake.save];
  const imported = await invoke(
    "characters:variant-import",
    saved,
    "style-one",
  );
  expect(imported.definition.description).toBe("Common Sunset identity");
  expect(imported.definition.styleVariants[1]).toEqual(
    saved.definition.styleVariants[1],
  );
  await invoke("resources:save", imported, "styled-sunset");
  fake.response = 1;
  const draft = await invoke("characters:variant-delete", saved, "style-one");
  expect(draft.definition.styleVariants).toHaveLength(1);
  expect(
    (await invoke("resources:read", "character", "styled-sunset")).definition
      .styleVariants,
  ).toHaveLength(2);
  await invoke("resources:save", draft, "styled-sunset");
  expect(
    (await invoke("resources:read", "character", "styled-sunset")).images,
  ).toHaveLength(1);
  expect(
    (await repository.load(project)).characterDesigns!["styled-sunset"]
      .styleVariants,
  ).toHaveLength(2);
});

it("stores, exports and imports visual solutions with images and conflict-safe copies", async () => {
  const file = newResource("solution", "tall-figure");
  if (file.kind !== "solution") throw Error();
  file.definition.name = "Tall figure with insets";
  file.definition.take =
    "A tall silhouette anchors small adjacent reaction panels";
  file.definition.ignore =
    "Do not copy the source cast, text, plot or painting style";
  file.definition.tags = ["scale", "insets"];
  const saved = await invoke("resources:save", await withImage(file));
  expect(saved.kind).toBe("solution");
  expect(saved.definition.version.number).toBe(1);
  expect(saved.images).toHaveLength(1);
  expect(await invoke("resources:list", "solution")).toMatchObject([
    { id: "tall-figure", name: file.definition.name },
  ]);
  fake.save = path.join(root, "solution.solution.json");
  expect(await invoke("resources:export", "solution", "tall-figure")).toBe(
    true,
  );
  const exported = JSON.parse(await readFile(fake.save, "utf8"));
  expect(exported).toEqual(saved);
  fake.open = [fake.save];
  const copy = await invoke("resources:import", "solution");
  expect(copy.definition.id).not.toBe(saved.definition.id);
  expect(copy.definition.take).toBe(saved.definition.take);
  expect(copy.images).toHaveLength(1);
  expect(await invoke("resources:list", "solution")).toHaveLength(2);
});

it("applies independent solution snapshots to a page and preserves prompt history after library changes and deletion", async () => {
  const file = newResource("solution", "diagonal");
  if (file.kind !== "solution") throw Error();
  file.definition.take = "Use a diagonal transition to reveal the reaction";
  file.definition.ignore = "Ignore source dialogue and cast";
  const saved = await invoke("resources:save", await withImage(file));
  let p = await repository.load(project);
  const page = appendPage(p);
  page.brief = "One character notices the glass.";
  p.revision++;
  await repository.save(project, p);
  const style = structuredClone(p.style);
  p = await invoke("solutions:select", saved.definition.id, page.id);
  const snapshot = p.pages[0].visualSolutions![0];
  expect(snapshot.take).toBe(file.definition.take);
  expect(snapshot.version!.number).toBe(1);
  expect(snapshot.referenceAssetIds[0]).not.toBe(
    saved.definition.referenceAssetIds[0],
  );
  const imageId = snapshot.referenceAssetIds[0];
  expect(
    (await readFile(path.join(project, p.assets[imageId].path))).length,
  ).toBeGreaterThan(0);
  const prompt = preparePrompt(p, p.pages[0], false, "generate");
  expect(prompt.text).toContain(file.definition.take);
  expect(prompt.text).toContain(file.definition.ignore);
  expect(prompt.text).toContain("not a drawing style");
  expect(prompt.assetIds).toContain(imageId);
  expect(p.style).toEqual(style);
  const originalPrompt = prompt.text;
  p.revision++;
  await repository.save(project, p);
  saved.definition.take = "Changed library direction";
  const updated = await invoke("resources:save", saved, saved.definition.id);
  expect(updated.definition.version.number).toBe(2);
  fake.response = 1;
  await invoke("resources:delete", "solution", saved.definition.id);
  p = await repository.load(project);
  expect(p.pages[0].visualSolutions![0]).toEqual(snapshot);
  expect(p.pages[0].prompts[0].text).toBe(originalPrompt);
  expect(
    (await readFile(path.join(project, p.assets[imageId].path))).length,
  ).toBeGreaterThan(0);
  expect(await invoke("resources:list", "solution")).toEqual([]);
});

it("rejects incomplete visual solution imports without creating a catalog entry", async () => {
  const file = newResource("solution", "bad-solution");
  if (file.kind !== "solution") throw Error();
  file.definition.referenceAssetIds = ["missing"];
  await expect(invoke("resources:save", file)).rejects.toThrow();
  expect(await invoke("resources:list", "solution")).toEqual([]);
  expect(() =>
    invoke("solutions:select", "bad-solution", "../outside"),
  ).toThrow();
});

it("keeps solution history with old images, restores as a new revision and rejects stale writes", async () => {
  const file = newResource("solution", "history-card");
  const first = await invoke(
    "resources:save",
    await withImage(file),
    undefined,
    "Original reference",
  );
  const changed = structuredClone(first);
  changed.definition.take = "A different rhythm";
  changed.definition.referenceAssetIds = [];
  changed.images = [];
  const second = await invoke(
    "resources:save",
    changed,
    first.definition.id,
    "Remove the image",
  );
  const history = await invoke("solutions:history", first.definition.id);
  expect(history.map((item: any) => item.number)).toEqual([1, 2]);
  expect(history[0].note).toBe("Original reference");
  const historical = await invoke(
    "solutions:read-version",
    first.definition.id,
    history[0].id,
  );
  expect(historical).toEqual(first);
  expect(historical.images).toHaveLength(1);
  await expect(
    invoke("resources:save", first, first.definition.id),
  ).rejects.toThrow("уже обновлена");
  historical.definition.version = second.definition.version;
  const restored = await invoke(
    "resources:save",
    historical,
    first.definition.id,
    "Restore original",
  );
  expect(restored.definition.version.number).toBe(3);
  expect(restored.images).toHaveLength(1);
  expect(
    (await invoke("solutions:read-version", first.definition.id, history[1].id))
      .definition.take,
  ).toBe("A different rhythm");
  await expect(
    invoke("solutions:read-version", first.definition.id, "unknown"),
  ).rejects.toThrow("не найдена");
  expect(
    (await invoke("resources:list", "solution"))[0].solution.version.number,
  ).toBe(3);
});
