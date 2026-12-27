import { it, expect, afterEach } from "vitest";
import { mkdtemp, rm, writeFile, readFile, cp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ProjectRepository } from "./projectRepository";
import { CheckpointRepository } from "./checkpointRepository";
import { createProject } from "../../shared/model";
const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0))
    await rm(dir, { recursive: true, force: true });
});
async function setup() {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-checkpoint-"));
  dirs.push(root);
  const projects = new ProjectRepository(),
    checkpoints = new CheckpointRepository(projects),
    p = createProject();
  p.assets.image = {
    id: "image",
    path: "assets/image.png",
    mime: "image/png",
    width: 1,
    height: 1,
  };
  p.story.assetIds = ["image"];
  p.story.setting = "Frozen forest";
  await projects.create(root, p);
  await writeFile(path.join(root, "assets/image.png"), "original");
  return { root, projects, checkpoints, p };
}
it("restores a portable snapshot including images and preserves the state being replaced", async () => {
  const { root, projects, checkpoints, p } = await setup();
  await checkpoints.create(root, "First version");
  const [first] = await checkpoints.list(root);
  p.revision++;
  p.story.setting = "City";
  await projects.save(root, p);
  await writeFile(path.join(root, "assets/image.png"), "replacement");
  const moved = await mkdtemp(path.join(os.tmpdir(), "comic-moved-"));
  dirs.push(moved);
  await cp(root, moved, { recursive: true });
  const movedProjects = new ProjectRepository(),
    movedPoints = new CheckpointRepository(movedProjects);
  const restored = await movedPoints.restore(moved, first.id);
  expect(restored.story.setting).toBe("Frozen forest");
  expect(restored.revision).toBe(2);
  expect(await readFile(path.join(moved, "assets/image.png"), "utf8")).toBe(
    "original",
  );
  const before = (await movedPoints.list(moved)).find(
    (s) => s.name === "Перед восстановлением",
  )!;
  const saved = await new ProjectRepository().load(
    path.join(moved, "checkpoints", before.id),
  );
  expect(saved.story.setting).toBe("City");
  expect(
    await readFile(
      path.join(moved, "checkpoints", before.id, "assets/image.png"),
      "utf8",
    ),
  ).toBe("replacement");
});
it("does not replace the live manifest when a checkpoint image is missing", async () => {
  const { root, projects, checkpoints, p } = await setup();
  await checkpoints.create(root, "Good");
  const [point] = await checkpoints.list(root);
  await rm(path.join(root, "checkpoints", point.id, "assets/image.png"));
  await expect(checkpoints.restore(root, point.id)).rejects.toThrow();
  expect(await projects.load(root)).toEqual(p);
});
it("rejects path traversal and does not publish an incomplete checkpoint", async () => {
  const { root, checkpoints } = await setup();
  await expect(checkpoints.restore(root, "../../outside")).rejects.toThrow();
  await rm(path.join(root, "assets/image.png"));
  await expect(checkpoints.create(root, "Incomplete")).rejects.toThrow();
  expect(await checkpoints.list(root)).toEqual([]);
});
