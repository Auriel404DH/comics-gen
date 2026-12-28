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

it("lists five structured built-ins without inventing image assets or modifying the project", async () => {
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
    expect(style.profile.version).toBe("1.0.0");
    expect(style.profile.specification.length).toBeGreaterThan(300);
    expect(style.profile.visualCode.length).toBeGreaterThan(100);
    expect(style.profile.referenceRequirements).toHaveLength(1);
    expect(style.exampleAssetIds).toEqual([]);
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
  expect(selected.style.exampleAssetIds).toEqual([]);
  await expect(invoke("styles:save", builtin)).rejects.toThrow();
  const copy = {
    ...builtin,
    id: "my-copy",
    name: "My ink",
    profile: { ...builtin.profile, version: "1.0.1" },
  };
  await invoke("styles:save", copy);
  const listed = await invoke("styles:list");
  expect(listed.find((s: Style) => s.id === copy.id).profile.version).toBe(
    "1.0.1",
  );
  expect(listed.find((s: Style) => s.id === builtin.id).profile.version).toBe(
    "1.0.0",
  );
  expect(
    (await repository.load(path.join(root, "project"))).style.profile!.version,
  ).toBe("1.0.0");
});
