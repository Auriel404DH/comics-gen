import { it, expect, afterEach } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LayoutPresetRepository } from "./layoutPresetRepository";
import type { LayoutPreset } from "../../shared/model";
let root: string;
afterEach(async () => {
  if (root) await rm(root, { recursive: true, force: true });
});
it("persists saved grids across restarts and serializes concurrent saves", async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "comic-layouts-"));
  const repo = new LayoutPresetRepository(root);
  const preset: LayoutPreset = {
    id: "favorite",
    name: "Favorite",
    panels: [
      {
        x: 24,
        y: 24,
        width: 1000,
        height: 1800,
        shape: "rectangle",
        borderColor: "#fff",
        borderWidth: 0,
        zIndex: 0,
      },
    ],
    background: "#ffffff",
    margin: 24,
    gutter: 20,
  };
  expect(await repo.list()).toEqual([]);
  await Promise.all([
    repo.save(preset),
    repo.save({ ...preset, id: "second", name: "Second" }),
  ]);
  const restarted = new LayoutPresetRepository(root);
  expect((await restarted.list()).map((s) => s.id)).toEqual([
    "favorite",
    "second",
  ]);
  await expect(repo.save({ ...preset, name: "" })).rejects.toThrow();
  expect((await restarted.list()).length).toBe(2);
});
