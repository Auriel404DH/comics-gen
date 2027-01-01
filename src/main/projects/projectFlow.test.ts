import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, rm, rmdir, stat } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { importScript } from "../../features/pages/pageWorkflow";
import { createProject } from "../../shared/model";
import { scriptSchema } from "../../shared/scriptSchema";
const fake = vi.hoisted(() => ({
  data: "",
  response: 0,
  onConfirm: undefined as (() => Promise<void>) | undefined,
  handlers: new Map<string, (...args: any[]) => any>(),
}));
vi.mock("electron", () => ({
  app: { getPath: () => fake.data },
  ipcMain: {
    handle: (name: string, handler: (...args: any[]) => any) =>
      fake.handlers.set(name, handler),
  },
  dialog: {
    showMessageBox: async () => {
      await fake.onConfirm?.();
      return { response: fake.response };
    },
  },
  shell: {},
  clipboard: {},
}));
import { registerProjectIpc } from "./projectIpc";
import { projectFolderName } from "./projectFolder";
import { registerLibraryIpc } from "./libraryIpc";
import { registerScriptIpc } from "./scriptIpc";
import { repository, setActiveRoot } from "./projectSession";
let root: string, previous: string | undefined;
const invoke = (name: string, ...args: any[]) =>
  fake.handlers.get(name)!(null, ...args);
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "comic-flow-"));
  previous = process.env.COMIC_TEST_ROOT;
  process.env.COMIC_TEST_ROOT = root;
  fake.data = path.join(root, ".app-data");
  fake.response = 0;
  fake.onConfirm = undefined;
  registerProjectIpc();
  registerLibraryIpc();
  registerScriptIpc();
});
afterEach(async () => {
  fake.handlers.clear();
  setActiveRoot("");
  if (previous === undefined) delete process.env.COMIC_TEST_ROOT;
  else process.env.COMIC_TEST_ROOT = previous;
  await rm(root, { recursive: true, force: true });
});
it("keeps independent projects and idea snapshots while detecting duplicate scenarios", async () => {
  const first = await invoke("project:create");
  const idea = {
    id: "idea-one",
    title: "Lanterns",
    description: "A light in the snow",
    genre: "",
    setting: "Forest",
    world: "No sun",
  };
  await invoke("ideas:save", idea);
  first.idea = structuredClone(idea);
  first.revision++;
  await invoke("project:save", first);
  const script = scriptSchema.parse({
    schemaVersion: 2,
    scenarioId: "same-story",
    story: { title: "Lanterns" },
    pages: [
      { id: "page-one", frames: [{ id: "panel-one", action: "Snow falls" }] },
    ],
  });
  const imported = importScript(first, script);
  imported.revision++;
  await invoke("project:save", imported);
  const duplicate = await invoke("script:inspect", JSON.stringify(script));
  expect(duplicate.projects.map((p: { id: string }) => p.id)).toEqual([
    first.id,
  ]);
  const second = await invoke("project:create");
  expect(second.id).not.toBe(first.id);
  second.style.description = "Another drawing technique";
  const next = importScript(second, duplicate.document);
  next.revision++;
  await invoke("project:save", next);
  idea.description = "Changed shared idea";
  await invoke("ideas:save", idea);
  expect((await invoke("ideas:list"))[0].description).toBe(
    "Changed shared idea",
  );
  const original = await repository.load(
    path.join(root, projectFolderName(imported.story.title, first.id)),
  );
  expect(original.idea!.description).toBe("A light in the snow");
  expect(original.style.description).not.toBe(next.style.description);
  expect(original.script).toEqual(next.script);
  expect(
    (await invoke("script:inspect", JSON.stringify(script))).projects,
  ).toHaveLength(2);
  expect((await invoke("library:list")).projects).toHaveLength(2);
});

it("persists standalone pages through trash, restoration and archive", async () => {
  const p = await invoke("project:create");
  p.setup = "ready";
  p.pages.push({ id: "standalone", versions: [], prompts: [] });
  p.revision++;
  await invoke("project:save", p);
  const folder = path.join(root, projectFolderName(p.story.title, p.id));
  await invoke("library:status", folder, "archived");
  await invoke("library:status", folder, "trashed");
  await expect(invoke("library:open", folder)).rejects.toThrow();
  await invoke("library:status", folder, "restore");
  const restored = await invoke("library:open", folder);
  expect(restored.library.status).toBe("archived");
  expect(restored.script).toBeNull();
  expect(restored.pages[0].id).toBe("standalone");
  await expect(
    invoke("library:status", path.join(root, "unknown"), "trashed"),
  ).rejects.toThrow();
});

it("renames the folder and registry when the comic title changes", async () => {
  const project = await invoke("project:create");
  const previousFolder = path.join(
    root,
    projectFolderName(project.story.title, project.id),
  );
  project.story.title = "Two Suns: a / new story?";
  project.revision++;
  await invoke("project:save", project);
  const folder = path.join(
    root,
    projectFolderName(project.story.title, project.id),
  );
  expect(path.basename(folder)).toBe(
    `Two Suns a new story (${project.id.slice(0, 8)})`,
  );
  await expect(stat(previousFolder)).rejects.toThrow();
  const cards = await invoke("library:list");
  expect(cards.errors).toEqual([]);
  expect(cards.projects.map((p: any) => p.root)).toEqual([folder]);
  project.story.details = "Saved after the rename";
  project.revision++;
  await invoke("project:save", project);
  expect((await repository.load(folder)).story.details).toBe(
    project.story.details,
  );
});

it("keeps the original folder when the new folder name is occupied", async () => {
  const project = await invoke("project:create");
  const folder = path.join(
    root,
    projectFolderName(project.story.title, project.id),
  );
  project.story.title = "Occupied";
  const destination = path.join(
    root,
    projectFolderName(project.story.title, project.id),
  );
  await mkdir(destination);
  project.revision++;
  await expect(invoke("project:save", project)).rejects.toThrow(
    "уже существует",
  );
  expect((await repository.load(folder)).story.title).toBe("Occupied");
  await rmdir(destination);
  await invoke("project:save", project);
  expect((await invoke("library:list")).errors).toEqual([]);
  expect((await repository.load(destination)).id).toBe(project.id);
});

it("empties only confirmed managed trash and keeps active comics", async () => {
  const trashed = await invoke("project:create"),
    kept = await invoke("project:create");
  const folder = path.join(
    root,
    projectFolderName(trashed.story.title, trashed.id),
  );
  await invoke("library:status", folder, "trashed");
  expect((await invoke("library:empty-trash")).deleted).toBe(0);
  expect(await stat(folder)).toBeDefined();
  fake.response = 1;
  expect((await invoke("library:empty-trash")).deleted).toBe(1);
  await expect(stat(folder)).rejects.toThrow();
  expect((await invoke("library:list")).projects.map((p: any) => p.id)).toEqual(
    [kept.id],
  );
  expect((await invoke("library:empty-trash")).deleted).toBe(0);
});
it("rechecks trash status after the confirmation dialog", async () => {
  const project = await invoke("project:create"),
    folder = path.join(
      root,
      projectFolderName(project.story.title, project.id),
    );
  await invoke("library:status", folder, "trashed");
  fake.response = 1;
  fake.onConfirm = async () => {
    await invoke("library:status", folder, "restore");
  };
  const result = await invoke("library:empty-trash");
  expect(result.deleted).toBe(0);
  expect(result.errors).toHaveLength(1);
  expect((await repository.load(folder)).library.status).toBe("active");
});

it("refuses permanent deletion of folders that are not managed comic directories", async () => {
  const p = createProject(),
    folder = path.join(root, "external-folder");
  p.library.status = "trashed";
  await repository.create(folder, p);
  fake.response = 1;
  const result = await invoke("library:empty-trash");
  expect(result.deleted).toBe(0);
  expect(result.errors).toHaveLength(1);
  expect(await stat(folder)).toBeDefined();
});
