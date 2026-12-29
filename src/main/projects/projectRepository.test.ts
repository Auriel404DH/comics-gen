import { it, expect, afterEach } from "vitest";
import { mkdtemp, rm, writeFile, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ProjectRepository } from "./projectRepository";
import { createProject } from "../../shared/model";
const dirs: string[] = [];
afterEach(async () => {
  for (const d of dirs.splice(0)) await rm(d, { recursive: true, force: true });
});
it("round trips Cyrillic paths and ignores a late stale save", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "Комиксы с пробелами-"));
  dirs.push(root);
  const repo = new ProjectRepository();
  const p = createProject();
  await repo.create(root, p);
  p.revision = 4;
  p.story.title = "Latest";
  await repo.save(root, p);
  p.revision = 3;
  p.story.title = "Old";
  await expect(repo.save(root, p)).rejects.toThrow("STALE");
  expect((await repo.load(root)).story.title).toBe("Latest");
});
it("recovers the last valid manifest and reports corruption instead of making an empty project", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-"));
  dirs.push(root);
  const repo = new ProjectRepository();
  const p = createProject();
  await repo.create(root, p);
  p.revision = 1;
  await repo.save(root, p);
  await writeFile(path.join(root, "manifest.json"), "{");
  expect((await repo.load(root)).id).toBe(p.id);
  expect(
    JSON.parse(
      await readFile(path.join(root, "manifest.previous.json"), "utf8"),
    ).id,
  ).toBe(p.id);
});
it("rejects broken image references instead of saving an unopenable project", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-invalid-"));
  dirs.push(root);
  const repo = new ProjectRepository();
  const p = createProject();
  await repo.create(root, p);
  p.pages = [
    {
      id: "p",
      versions: [
        { id: "v", assetId: "missing", approved: false, createdAt: "now" },
      ],
      prompts: [],
    },
  ];
  await expect(repo.save(root, p)).rejects.toThrow();
  expect((await repo.load(root)).pages).toHaveLength(0);
});
it("does not replace a healthy backup with a corrupt recovered manifest", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-backup-"));
  dirs.push(root);
  const repo = new ProjectRepository();
  const p = createProject();
  await repo.create(root, p);
  p.revision = 1;
  await repo.save(root, p);
  await writeFile(path.join(root, "manifest.json"), "{");
  const recovered = await repo.load(root);
  recovered.revision = 2;
  await repo.save(root, recovered);
  expect(
    JSON.parse(
      await readFile(path.join(root, "manifest.previous.json"), "utf8"),
    ).id,
  ).toBe(p.id);
});
it("rejects equal-revision content from another writer", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-writer-"));
  dirs.push(root);
  const p = createProject(),
    one = new ProjectRepository(),
    two = new ProjectRepository();
  await one.create(root, p);
  await two.load(root);
  p.story.title = "Other writer";
  await expect(two.save(root, p)).rejects.toThrow("STALE");
});
