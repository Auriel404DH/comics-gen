import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import sharp from "sharp";
import { createProject, emptyVisual } from "../../shared/model";
import { ensureCover } from "../../shared/publication";
const fake = vi.hoisted(() => ({ root: "" }));
vi.mock("../assets/assetIpc", () => ({
  resolveAsset: async (relative: string) => path.join(fake.root, relative),
}));
import { exportPublicationImages } from "./publicationImages";
beforeEach(async () => {
  fake.root = await mkdtemp(path.join(tmpdir(), "comic-publication-images-"));
  await mkdir(path.join(fake.root, "exports"));
});
afterEach(async () => {
  await rm(fake.root, { recursive: true, force: true });
});
it("exports the cover first, honors its image flag and cleans failed bundles", async () => {
  const project = createProject();
  const bytes = await sharp({
    create: { width: 120, height: 180, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  await writeFile(path.join(fake.root, "art.png"), bytes);
  project.assets.art = {
    id: "art",
    path: "art.png",
    mime: "image/png",
    width: 120,
    height: 180,
  };
  const version = {
    id: "v1",
    assetId: "art",
    approved: false,
    createdAt: new Date().toISOString(),
  };
  project.pages = [
    { ...emptyVisual("page-one"), activeVersionId: "v1", versions: [version] },
  ];
  const cover = ensureCover(project);
  cover.versions = [version];
  cover.activeVersionId = "v1";
  const destination = path.join(fake.root, "exports");
  const first = await exportPublicationImages(project, destination);
  expect(await readdir(first)).toEqual([
    "000-cover.png",
    "001-page.png",
    "images.json",
  ]);
  project.coverSettings!.includeImages = false;
  const second = await exportPublicationImages(project, destination);
  expect(await readdir(second)).toEqual(["001-page.png", "images.json"]);
  project.coverSettings!.includeImages = true;
  cover.versions[0] = { ...version, assetId: "missing" };
  const before = await readdir(destination);
  await expect(exportPublicationImages(project, destination)).rejects.toThrow();
  expect(await readdir(destination)).toEqual(before);
  expect(await readFile(path.join(fake.root, "art.png"))).toEqual(bytes);
});
