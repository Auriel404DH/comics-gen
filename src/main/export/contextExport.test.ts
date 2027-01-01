import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  readdir,
  rm,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { createProject, emptyVisual } from "../../shared/model";
import { solutionSchema } from "../../shared/resourceSchema";
vi.mock("electron", () => ({ app: { getPath: () => "unused" } }));
import { exportProjectContext } from "./contextExport";
let root: string;
beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "context-export-"));
  await mkdir(path.join(root, "assets"));
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});
async function fixture() {
  const project = createProject();
  project.assets.art = {
    id: "art",
    path: "assets/art.png",
    mime: "image/png",
    width: 20,
    height: 30,
  };
  project.pages = [
    {
      ...emptyVisual("page"),
      versions: [
        { id: "approved", assetId: "art", approved: true, createdAt: "today" },
      ],
    },
  ];
  await writeFile(
    path.join(root, "assets/art.png"),
    await sharp({
      create: { width: 20, height: 30, channels: 3, background: "blue" },
    })
      .png()
      .toBuffer(),
  );
  return project;
}
it("exports a full package, persists its base, detects image changes and sends deletion markers", async () => {
  const project = await fixture();
  const sources = { solutions: [], images: new Map() };
  const first = await exportProjectContext(
    project,
    root,
    root,
    "full",
    sources,
  );
  const full = JSON.parse(
    await readFile(path.join(first!.folder!, "context.json"), "utf8"),
  );
  expect(full.manifest.mode).toBe("full");
  expect(full.responseFormats.script.$schema).toContain("json-schema");
  expect(
    await sharp(
      path.join(first!.folder!, full.attachments[0].filename),
    ).metadata(),
  ).toMatchObject({ width: 20, height: 30 });
  expect(
    await exportProjectContext(project, root, root, "update", sources),
  ).toBeNull();
  project.pages = [];
  const next = await exportProjectContext(
    project,
    root,
    root,
    "update",
    sources,
  );
  const update = JSON.parse(
    await readFile(path.join(next!.folder!, "context.json"), "utf8"),
  );
  expect(update.manifest.baseExportId).toBe(full.manifest.exportId);
  expect(update.deletedEntityKeys).toContain("pages:page");
  expect(update.deletedImageKeys).toEqual([full.attachments[0].key]);
});
it("does not advance the base or leave a partial bundle for corrupt images", async () => {
  const project = await fixture();
  await writeFile(path.join(root, "assets/art.png"), "broken");
  await expect(
    exportProjectContext(project, root, root, "full", {
      solutions: [],
      images: new Map(),
    }),
  ).rejects.toThrow();
  expect(
    (await readdir(root)).filter((name) => name.startsWith("comic-context-")),
  ).toEqual([]);
  await expect(
    readFile(path.join(root, ".context-export-state.json")),
  ).rejects.toThrow();
});
it("refuses project assets outside their root", async () => {
  const project = await fixture();
  project.assets.art.path = "../outside.png";
  await expect(
    exportProjectContext(project, root, root, "full", {
      solutions: [],
      images: new Map(),
    }),
  ).rejects.toThrow();
});
it("detects external library edits and image bytes without a project revision change", async () => {
  const project = await fixture();
  const library = path.join(root, "library");
  await mkdir(path.join(library, "assets"), { recursive: true });
  const libraryAsset = { ...project.assets.art };
  await writeFile(
    path.join(library, libraryAsset.path),
    await readFile(path.join(root, project.assets.art.path)),
  );
  const solution = solutionSchema.parse({
    id: "library",
    name: "Inset",
    referenceAssetIds: ["art"],
  });
  const sources = {
    solutions: [solution],
    images: new Map([
      ["solution:library:art", { root: library, asset: libraryAsset }],
    ]),
  };
  const first = await exportProjectContext(
    project,
    root,
    root,
    "full",
    sources,
  );
  solution.pacing = "Slow down";
  await writeFile(
    path.join(library, libraryAsset.path),
    await sharp({
      create: { width: 20, height: 30, channels: 3, background: "red" },
    })
      .png()
      .toBuffer(),
  );
  const next = await exportProjectContext(
    project,
    root,
    root,
    "update",
    sources,
  );
  const update = JSON.parse(
    await readFile(path.join(next!.folder!, "context.json"), "utf8"),
  );
  expect(update.manifest.sourceRevision).toBe(project.revision);
  expect(update.manifest.baseExportId).toBe(first!.exportId);
  expect(update.sections.visualLibrary[0].data.pacing).toBe("Slow down");
  expect(update.attachments.map((entry: { key: string }) => entry.key)).toEqual(
    ["solution:library:art"],
  );
});
it("uses a full package for a corrupt checkpoint", async () => {
  const project = await fixture();
  await writeFile(path.join(root, ".context-export-state.json"), "broken");
  const result = await exportProjectContext(project, root, root, "update", {
    solutions: [],
    images: new Map(),
  });
  expect(result!.mode).toBe("full");
});
