import { afterEach, expect, it } from "vitest";
import { mkdtemp, cp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { loadBuiltInStyles, installBuiltInReferences } from "./builtInStyles";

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
