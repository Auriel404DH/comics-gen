import { it, expect, vi, afterEach } from "vitest";
import { mkdtemp, rm, mkdir, writeFile } from "node:fs/promises";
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
import { registerProjectIpc } from "./projectIpc";
import { repository, activeRoot } from "./projectSession";
import { registerLibraryIpc } from "./libraryIpc";
import { rememberProject } from "./projectRegistry";
import { createProject } from "../../shared/model";
let root: string;
const oldRoot = process.env.COMIC_TEST_ROOT;
afterEach(async () => {
  if (oldRoot === undefined) delete process.env.COMIC_TEST_ROOT;
  else process.env.COMIC_TEST_ROOT = oldRoot;
  if (root) await rm(root, { recursive: true, force: true });
  fake.handlers.clear();
});
const invoke = (name: string, ...args: any[]) =>
  fake.handlers.get(name)!(null, ...args);
it("discovers legacy folders, keeps metadata portable, and restores trash to its prior section", async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "comic-library-"));
  fake.data = path.join(root, ".app-data");
  process.env.COMIC_TEST_ROOT = root;
  const legacy = path.join(root, "1"),
    p = createProject();
  p.story.title = "Lanterns";
  await repository.create(legacy, p);
  await mkdir(path.join(root, "broken"));
  await writeFile(path.join(root, "broken", "manifest.json"), "{");
  registerLibraryIpc();
  let result = await invoke("library:list");
  expect(result.projects).toHaveLength(1);
  expect(result.errors).toHaveLength(1);
  expect(result.projects[0].status).toBe("active");
  await invoke("library:open", legacy);
  expect(activeRoot).toBe(legacy);
  expect((await invoke("library:list")).projects[0].openedAt).not.toBe("");
  await invoke("library:status", legacy, "completed");
  await invoke("library:status", legacy, "trashed");
  await expect(invoke("library:open", legacy)).rejects.toThrow();
  await invoke("library:status", legacy, "restore");
  result = await invoke("library:list");
  expect(result.projects[0].status).toBe("completed");
  expect((await repository.load(legacy)).library?.status).toBe("completed");
  await expect(
    invoke("library:open", path.join(root, "unknown")),
  ).rejects.toThrow();
});
it("creates a project and registers it for the home screen", async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "comic-create-"));
  fake.data = path.join(root, ".app-data");
  process.env.COMIC_TEST_ROOT = root;
  registerProjectIpc();
  registerLibraryIpc();
  const p = await invoke("project:create");
  expect((await repository.load(root)).id).toBe(p.id);
  expect((await invoke("library:list")).projects[0].id).toBe(p.id);
  await expect(invoke("project:create")).rejects.toThrow();
});

it("ignores asset-only folders but reports missing registered projects", async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "comic-discovery-"));
  fake.data = path.join(root, ".app-data");
  process.env.COMIC_TEST_ROOT = root;
  await mkdir(path.join(root, "pictures"));
  await writeFile(path.join(root, "pictures", "image.png"), "image bytes");
  const missing = path.join(root, "missing");
  await rememberProject(missing);
  registerLibraryIpc();
  const result = await invoke("library:list");
  expect(result.projects).toEqual([]);
  expect(result.errors).toHaveLength(1);
  expect(result.errors[0]).toContain(missing);
});

it("reads thumbnail covers and keeps projects visible when the cover is missing", async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "comic-covers-"));
  fake.data = path.join(root, ".app-data");
  process.env.COMIC_TEST_ROOT = root;
  const folder = path.join(root, "comic");
  const p = createProject();
  p.assets.cover = {
    id: "cover",
    path: "assets/original.jpg",
    thumbnailPath: "assets/thumbnail.png",
    mime: "image/jpeg",
    width: 10,
    height: 10,
  };
  p.library = {
    status: "active",
    coverAssetId: "cover",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  await repository.create(folder, p);
  await writeFile(path.join(folder, "assets/thumbnail.png"), "thumbnail bytes");
  registerLibraryIpc();
  const first = await invoke("library:list");
  expect(first.errors).toEqual([]);
  expect(first.projects[0].cover).toBe(
    `data:image/png;base64,${Buffer.from("thumbnail bytes").toString("base64")}`,
  );
  await rm(path.join(folder, "assets/thumbnail.png"));
  const second = await invoke("library:list");
  expect(second.errors).toEqual([]);
  expect(second.projects).toHaveLength(1);
  expect(second.projects[0].cover).toBeUndefined();
});
