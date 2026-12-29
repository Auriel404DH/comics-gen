import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { importScript } from "../../features/pages/pageWorkflow";
import { scriptSchema } from "../../shared/scriptSchema";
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
  dialog: {},
  shell: {},
  clipboard: {},
}));
import { registerProjectIpc } from "./projectIpc";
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
  const original = await repository.load(path.join(root, first.id));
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
  const folder = path.join(root, p.id);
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
