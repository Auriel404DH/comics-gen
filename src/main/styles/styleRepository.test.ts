import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Style } from "../../shared/model";

const fake = vi.hoisted(() => ({
  data: "",
  handlers: new Map<string, (...args: any[]) => any>(),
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
  dialog: {},
}));
import { registerStyleIpc } from "./styleRepository";
import { repository, setActiveRoot } from "../projects/projectSession";
import { createProject, defaultStyle } from "../../shared/model";

let root: string;
const invoke = (name: string, ...args: any[]) =>
  fake.handlers.get(name)!(null, ...args);
beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "comic-style-profile-"));
  fake.data = path.join(root, "user-data");
  setActiveRoot(path.join(root, "project"));
  await repository.create(path.join(root, "project"), createProject());
  registerStyleIpc();
});
afterEach(async () => {
  fake.handlers.clear();
  setActiveRoot("");
  await rm(root, { recursive: true, force: true });
});

it("provides a real bundled reference for each profile and carries it into the project", async () => {
  const styles = (await invoke("styles:list")).filter(
    (style: any) => style.builtIn,
  );
  for (const style of styles) {
    expect(style.exampleAssetIds).toHaveLength(1);
    const id = style.exampleAssetIds[0];
    const data = await invoke("styles:read-example", style.id, id);
    expect(data).toMatch(/^data:image\/png;base64,/);
    const selected = await invoke("styles:select", style.id);
    expect(selected.assets[id].width).toBeGreaterThan(500);
    expect(
      await readFile(path.join(root, "project", selected.assets[id].path)),
    ).toEqual(Buffer.from(data.split(",")[1], "base64"));
  }
});

it("keeps an older text-only project snapshot unchanged when references become available", async () => {
  const builtin = (await invoke("styles:list")).find(
    (style: Style) => style.id === "ink-creatures",
  );
  const p = await repository.load(path.join(root, "project"));
  p.style = {
    ...builtin,
    exampleAssetIds: [],
    profile: { ...builtin.profile, version: "1.0.0" },
  };
  p.revision++;
  await repository.save(path.join(root, "project"), p);
  const saved = await repository.load(path.join(root, "project"));
  await invoke("styles:list");
  expect((await repository.load(path.join(root, "project"))).style).toEqual(
    saved.style,
  );
});

it("lists five structured built-ins with supplied image assets or modifying the project", async () => {
  const before = await repository.load(path.join(root, "project"));
  const styles = await invoke("styles:list");
  expect(styles.filter((s: any) => s.builtIn).map((s: Style) => s.id)).toEqual([
    "ink-creatures",
    "soft-flat-graphic",
    "textured-paper-cutout",
    "angular-paper-gothic",
    "shadow-silhouette-wash",
  ]);
  for (const style of styles.filter((s: any) => s.builtIn)) {
    expect(style.profile.version).toBe("1.1.0");
    expect(style.profile.specification.length).toBeGreaterThan(300);
    expect(style.profile.visualCode.length).toBeGreaterThan(100);
    expect(style.profile.referenceRequirements).toHaveLength(1);
    expect(style.exampleAssetIds).toHaveLength(1);
  }
  expect(await repository.load(path.join(root, "project"))).toEqual(before);
});

it("keeps a legacy library, its lettering and its real reference while adding built-ins", async () => {
  const legacy = {
    ...defaultStyle(),
    id: "legacy-user",
    name: "My old style",
    exampleAssetIds: ["ref"],
  };
  legacy.letteringDefaults.dialogue.fontSize = 47;
  const asset = {
    id: "ref",
    path: "assets/ref.png",
    mime: "image/png",
    width: 1,
    height: 1,
  };
  const folder = path.join(fake.data, "styles");
  await mkdir(path.join(folder, "assets"), { recursive: true });
  await writeFile(
    path.join(folder, "assets/ref.png"),
    "existing reference bytes",
  );
  const text = JSON.stringify([{ style: legacy, assets: { ref: asset } }]);
  await writeFile(path.join(folder, "library.json"), text);
  const styles = await invoke("styles:list");
  expect(styles.filter((s: any) => s.builtIn)).toHaveLength(5);
  expect(styles.find((s: Style) => s.id === legacy.id)).toMatchObject(legacy);
  expect(await readFile(path.join(folder, "library.json"), "utf8")).toBe(text);
  const selected = await invoke("styles:select", legacy.id);
  expect(selected.style).toEqual(legacy);
  expect(await readFile(path.join(root, "project", asset.path), "utf8")).toBe(
    "existing reference bytes",
  );
});

it("selects a profile as a project snapshot and saves edits only as a user copy", async () => {
  const builtin = (await invoke("styles:list")).find(
    (s: Style) => s.id === "ink-creatures",
  );
  expect(builtin).toBeDefined();
  const selected = await invoke("styles:select", builtin.id);
  expect(selected.style.profile).toEqual(builtin.profile);
  expect(selected.style.exampleAssetIds).toEqual(builtin.exampleAssetIds);
  await expect(invoke("styles:save", builtin)).rejects.toThrow();
  const copy = {
    ...builtin,
    id: "my-copy",
    name: "My ink",
    profile: { ...builtin.profile, version: "1.1.1" },
  };
  await invoke("styles:save", copy);
  const listed = await invoke("styles:list");
  expect(listed.find((s: Style) => s.id === copy.id).profile.version).toBe(
    "1.1.1",
  );
  expect(listed.find((s: Style) => s.id === builtin.id).profile.version).toBe(
    "1.1.0",
  );
  expect(
    (await repository.load(path.join(root, "project"))).style.profile!.version,
  ).toBe("1.1.0");
});
