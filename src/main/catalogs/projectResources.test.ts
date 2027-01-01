import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { mkdtemp, mkdir, readFile, readdir, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import sharp from "sharp";
import { createProject, emptyVisual } from "../../shared/model";
import { newResource } from "../../shared/resourceSchema";
import {
  projectResourceTargets,
  type ResourceComparison,
  type ResourceTarget,
} from "../../shared/libraryResources";
import { projectSchema } from "../../shared/projectSchema";
import { preparePrompt } from "../../features/pages/pageWorkflow";

const context = vi.hoisted(() => ({ profile: "" }));
vi.mock("electron", () => ({
  app: { getPath: () => context.profile, getAppPath: () => process.cwd() },
  ipcMain: { handle: vi.fn() },
  dialog: {},
}));
import { repository, setActiveRoot } from "../projects/projectSession";
import { saveResource } from "./resourceTransfer";
import {
  selectLibraryCharacter,
  removeCharacterDefinition,
} from "./characterRepository";
import { selectLibrarySolution } from "./solutionRepository";
import {
  compareProjectResource,
  updateProjectResource,
} from "./projectResources";

let root: string;
beforeEach(async () => {
  vi.stubEnv("COMICS_DATA_ROOT", "");
  context.profile = await mkdtemp(
    path.join(os.tmpdir(), "comic-resource-link-"),
  );
  root = path.join(context.profile, "project");
  await mkdir(path.join(root, "assets"), { recursive: true });
  const p = createProject();
  p.pages = [{ ...emptyVisual("page"), brief: "A quiet scene" }];
  p.story.characters = [
    {
      id: "local-hero",
      name: "Narrative name",
      description: "Narrative identity",
    },
  ];
  p.references["local-hero"] = emptyVisual("local-hero");
  await repository.save(root, p);
  setActiveRoot(root);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(context.profile, { recursive: true, force: true });
});
const request = (c: ResourceComparison, fields: string[]) => ({
  target: c.target,
  fields,
  currentSignature: c.currentSignature,
  librarySignature: c.librarySignature!,
  revision: c.revision,
});
async function image(color: string) {
  const bytes = await sharp({
    create: { width: 10, height: 12, channels: 4, background: color },
  })
    .png()
    .toBuffer();
  return `data:image/png;base64,${bytes.toString("base64")}`;
}
async function hero() {
  const file = newResource("character", "library-hero");
  if (file.kind !== "character") throw Error("character expected");
  file.definition.description = "Old identity";
  file.definition.referenceAssetIds = ["portrait"];
  file.images = [{ id: "portrait", dataUrl: await image("blue") }];
  return saveResource(file);
}
const target: ResourceTarget = {
  kind: "character",
  id: "local-hero",
  sourceId: "library-hero",
};

it("links aliased characters, selectively merges and preserves approved art and historical context", async () => {
  const saved = await hero();
  const p = await selectLibraryCharacter(saved.definition.id, "local-hero");
  expect(projectResourceTargets(p)).toContainEqual(target);
  const visual = p.pages[0];
  const prompt = preparePrompt(p, visual, false, "generate");
  const oldPrompt = structuredClone(prompt);
  const oldAssetId = p.references["local-hero"].versions[0].assetId;
  visual.versions.push({
    id: "art",
    assetId: oldAssetId,
    approved: true,
    createdAt: "today",
    promptId: prompt.id,
  });
  visual.activeVersionId = "art";
  p.revision++;
  await repository.save(root, p);
  saved.definition.description = "New identity";
  saved.definition.name = "Updated library name";
  await saveResource(saved);
  const comparison = await compareProjectResource(target);
  expect(comparison.fields).toEqual(
    expect.arrayContaining(["name", "description"]),
  );
  const updated = await updateProjectResource(
    request(comparison, ["description"]),
  );
  expect(updated.characterDesigns![target.id].description).toBe("New identity");
  expect(updated.characterDesigns![target.id].name).toBe(
    p.characterDesigns![target.id].name,
  );
  expect(updated.story.characters).toEqual(p.story.characters);
  expect(updated.pages).toEqual(p.pages);
  expect(updated.references).toEqual(p.references);
  expect(updated.pages[0].prompts[0]).toEqual(oldPrompt);
  await removeCharacterDefinition("library-hero");
  const missing = await compareProjectResource(target);
  expect(missing.missing).toBe(true);
  expect(
    projectSchema.parse(await repository.load(root)).pages[0].prompts[0],
  ).toEqual(oldPrompt);
});

it("copies updated portraits to new project IDs, keeping old prompt image bytes unchanged", async () => {
  const saved = await hero();
  const p = await selectLibraryCharacter(saved.definition.id, "local-hero");
  const oldId = p.characterDesigns![target.id].referenceAssetIds[0];
  const oldPath = path.join(root, p.assets[oldId].path);
  const oldBytes = await readFile(oldPath);
  saved.images[0].dataUrl = await image("red");
  await saveResource(saved);
  const c = await compareProjectResource(target);
  expect(c.fields).toEqual(["referenceAssetIds"]);
  const updated = await updateProjectResource(request(c, c.fields));
  const newId = updated.characterDesigns![target.id].referenceAssetIds[0];
  expect(newId).not.toBe(oldId);
  expect(await readFile(oldPath)).toEqual(oldBytes);
  expect(
    await readFile(path.join(root, updated.assets[newId].path)),
  ).not.toEqual(oldBytes);
  expect((await compareProjectResource(target)).fields).toEqual([]);
  const next = preparePrompt(updated, updated.pages[0], false, "generate");
  expect(next.assetIds).toContain(newId);
});

it("rejects stale library/project comparisons and unauthorized fields without writing assets", async () => {
  const saved = await hero();
  await selectLibraryCharacter(saved.definition.id, "local-hero");
  saved.definition.description = "Changed once";
  await saveResource(saved);
  const c = await compareProjectResource(target);
  const before = await readdir(path.join(root, "assets"));
  await expect(updateProjectResource(request(c, ["id"]))).rejects.toThrow(
    "Поле",
  );
  saved.definition.description = "Changed twice";
  await saveResource(saved);
  await expect(
    updateProjectResource(request(c, ["description"])),
  ).rejects.toThrow("изменились");
  const current = await compareProjectResource(target);
  const p = await repository.load(root);
  p.revision++;
  p.story.title = "User edit";
  await repository.save(root, p);
  await expect(
    updateProjectResource(request(current, ["description"])),
  ).rejects.toThrow("изменились");
  expect(await readdir(path.join(root, "assets"))).toEqual(before);
});

it("compares remapped solution images by content, updates only the selected page and labels partial merges honestly", async () => {
  const file = newResource("solution", "composition");
  if (file.kind !== "solution") throw Error("solution expected");
  file.definition.referenceAssetIds = ["example"];
  file.images = [{ id: "example", dataUrl: await image("green") }];
  const saved = await saveResource(file);
  if (saved.kind !== "solution") throw Error("solution expected");
  let p = await selectLibrarySolution(saved.definition.id, "page");
  expect(p.pages[0].visualSolutions![0].referenceAssetIds).not.toEqual(
    saved.definition.referenceAssetIds,
  );
  const t = projectResourceTargets(p).find((t) => t.kind === "solution")!;
  expect((await compareProjectResource(t)).fields).toEqual([]);
  saved.definition.description = "New composition";
  if (saved.kind !== "solution") throw Error("solution expected");
  saved.definition.take = "A new camera angle";
  await saveResource(saved);
  const c = await compareProjectResource(t);
  p = await updateProjectResource(request(c, ["description"]));
  expect(p.pages[0].visualSolutions![0].version).toBeUndefined();
  expect((await compareProjectResource(t)).fields).toEqual(["take"]);
  const rest = await compareProjectResource(t);
  p = await updateProjectResource(request(rest, rest.fields));
  expect(p.pages[0].visualSolutions![0].version?.number).toBe(2);
});

it("merges style rules and reference roles together without changing any page history", async () => {
  const p = await repository.load(root);
  const style = await saveResource({
    schemaVersion: 1,
    kind: "style",
    definition: p.style,
    images: [],
  });
  if (style.kind !== "style") throw Error("style expected");
  p.style = style.definition;
  p.revision++;
  await repository.save(root, p);
  style.definition.exampleAssetIds = ["new-example"];
  style.definition.referenceNotes = {
    "new-example": {
      role: "faces",
      take: "Geometry",
      ignore: "Cast",
      status: "primary",
    },
  };
  style.images = [{ id: "new-example", dataUrl: await image("yellow") }];
  await saveResource(style);
  const t = projectResourceTargets(p)[0],
    c = await compareProjectResource(t);
  expect(c.fields).toEqual(["references"]);
  const updated = await updateProjectResource(request(c, c.fields));
  const id = updated.style.exampleAssetIds[0];
  expect(updated.style.referenceNotes![id].role).toBe("faces");
  expect(updated.pages).toEqual(p.pages);
  expect((await compareProjectResource(t)).fields).toEqual([]);
});
