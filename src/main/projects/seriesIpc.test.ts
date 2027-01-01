import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { seriesSchema } from "../../shared/publicationSchema";
const fake = vi.hoisted(() => ({
  root: "",
  handlers: new Map<string, (...args: any[]) => any>(),
}));
vi.mock("electron", () => ({
  app: { getPath: () => fake.root },
  ipcMain: {
    handle: (name: string, handler: (...args: any[]) => any) =>
      fake.handlers.set(name, handler),
  },
}));
import { registerSeriesIpc } from "./seriesIpc";
beforeEach(async () => {
  vi.stubEnv("COMICS_DATA_ROOT", "");
  fake.root = await mkdtemp(path.join(tmpdir(), "comic-series-test-"));
  registerSeriesIpc();
});
afterEach(async () => {
  fake.handlers.clear();
  vi.unstubAllEnvs();
  await rm(fake.root, { recursive: true, force: true });
});
it("persists series history independently of project snapshots and rejects stale edits", async () => {
  const draft = seriesSchema.parse({
    id: "quiet-stories",
    name: "Quiet Stories",
    characters: [{ id: "hero", name: "Hero", firstIssue: 1 }],
  });
  const save = fake.handlers.get("series:save")!;
  const first = await save(null, draft);
  const snapshot = structuredClone(first);
  expect(first.revision).toBe(1);
  first.characters[0].firstIssue = 2;
  const second = await save(null, first);
  expect(second.revision).toBe(2);
  await expect(save(null, snapshot)).rejects.toThrow("уже обновлена");
  expect(snapshot.characters[0].firstIssue).toBe(1);
  expect(await fake.handlers.get("series:list")!()).toEqual([second]);
  const stored = JSON.parse(
    await readFile(
      path.join(fake.root, "series/entries/quiet-stories.json"),
      "utf8",
    ),
  );
  expect(stored.characters[0].firstIssue).toBe(2);
});
