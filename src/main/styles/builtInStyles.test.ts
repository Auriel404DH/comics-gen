import { afterEach, expect, it } from "vitest";
import { mkdtemp, cp, rm, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { loadBuiltInStyles, installBuiltInReferences } from "./builtInStyles";
import { createProject } from "../../shared/model";
import { ProjectRepository } from "../projects/projectRepository";
import {
  writeProjectArchive,
  readProjectArchive,
} from "../projects/projectArchive";
import { buildStyleTestPrompt } from "../../features/prompts/buildPrompt";

const directories: string[] = [];
afterEach(async () => {
  await Promise.all(
    directories
      .splice(0)
      .map((dir) => rm(dir, { recursive: true, force: true })),
  );
});
it("loads the same five independent profiles from relocated packaged resources", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-style-resources-"));
  directories.push(root);
  const bundled = path.join(root, "resources/styles");
  await cp(path.resolve("resources/styles"), bundled, { recursive: true });
  const styles = await loadBuiltInStyles(bundled);
  expect(styles).toHaveLength(5);
  expect(new Set(styles.map((s) => s.profile!.visualCode)).size).toBe(5);
  expect(
    styles.map((s) => s.profile!.referenceRequirements[0].filename),
  ).toEqual(Array(5).fill("reference.png"));
  for (const style of styles) {
    const assets = await installBuiltInReferences(
      bundled,
      path.join(root, "cache"),
      style,
    );
    expect(Object.keys(assets)).toEqual(style.exampleAssetIds);
    expect(Object.values(assets)[0].width).toBeGreaterThan(500);
  }
});
it("keeps a full artistic snapshot when archiving a project without its global style library", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-style-archive-"));
  directories.push(root);
  const [style] = await loadBuiltInStyles(path.resolve("resources/styles"));
  const p = createProject();
  p.style = style;
  p.styleLocked = true;
  p.assets = await installBuiltInReferences(
    path.resolve("resources/styles"),
    path.join(root, "source"),
    style,
  );
  await new ProjectRepository().create(path.join(root, "source"), p);
  await writeProjectArchive(
    path.join(root, "source"),
    path.join(root, "project.comicproj"),
  );
  const restored = await readProjectArchive(
    path.join(root, "project.comicproj"),
    path.join(root, "restored"),
  );
  expect(restored.style).toEqual(style);
  expect(restored.styleLocked).toBe(true);
  expect(restored.assets).toEqual(p.assets);
  const asset = p.assets[style.exampleAssetIds[0]];
  expect(await readFile(path.join(root, "restored", asset.path))).toEqual(
    await readFile(path.join(root, "source", asset.path)),
  );
});
it("uses the profile's visual code for its style test without claiming an attached image", async () => {
  const [style] = await loadBuiltInStyles(path.resolve("resources/styles"));
  const text = buildStyleTestPrompt(style);
  expect(text).toContain("Heavy expressive black ink masses");
  expect(text).not.toContain("No style reference image is included");
  const textOnly = buildStyleTestPrompt({ ...style, exampleAssetIds: [] });
  expect(textOnly).toContain("No style reference image is included");
});
