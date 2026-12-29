import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mkdtemp, mkdir, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { createProject, activeVersion } from "../../shared/model";
import { newResource } from "../../shared/resourceSchema";

const context = vi.hoisted(() => ({ root: "" }));
vi.mock("electron", () => ({
  app: { getPath: () => context.root },
  ipcMain: { handle: vi.fn() },
  dialog: {},
}));
import { saveResource } from "./resourceTransfer";
import { selectLibraryCharacter } from "./characterRepository";
import { repository, setActiveRoot } from "../projects/projectSession";

beforeEach(async () => {
  context.root = await mkdtemp(path.join(os.tmpdir(), "comic-resource-test-"));
});
afterEach(async () => {
  await rm(context.root, { recursive: true, force: true });
});
async function characterWithImage() {
  const file = newResource("character", "gwen");
  if (file.kind !== "character") throw Error("Expected character");
  const data = await sharp({
    create: { width: 8, height: 8, channels: 4, background: "blue" },
  })
    .png()
    .toBuffer();
  file.definition.referenceAssetIds = ["reference"];
  file.images = [
    {
      id: "reference",
      dataUrl: `data:image/png;base64,${data.toString("base64")}`,
    },
  ];
  return file;
}
it("reuses image files and IDs when only a definition changes", async () => {
  const saved = await saveResource(await characterWithImage());
  saved.definition.description = "Updated character description";
  const updated = await saveResource(saved);
  expect(updated.images).toEqual(saved.images);
  expect(updated.definition.description).toBe("Updated character description");
  expect(
    await readdir(path.join(context.root, "characters/assets")),
  ).toHaveLength(1);
});
it("validates all images before writing any imported asset", async () => {
  const saved = await saveResource(await characterWithImage());
  const file = await characterWithImage();
  file.definition.referenceAssetIds.push("broken");
  file.images.push({ id: "broken", dataUrl: "data:image/png;base64,AAAA" });
  await expect(saveResource(file)).rejects.toThrow();
  expect(
    await readdir(path.join(context.root, "characters/assets")),
  ).toHaveLength(1);
  expect((await saveResource(saved)).images).toEqual(saved.images);
});
it("preserves history but clears a stale active reference on text-only replacement", async () => {
  const saved = await saveResource(await characterWithImage());
  const root = path.join(context.root, "project");
  await mkdir(path.join(root, "assets"), { recursive: true });
  const p = createProject();
  await repository.save(root, p);
  setActiveRoot(root);
  const first = await selectLibraryCharacter(saved.definition.id);
  const repeated = await selectLibraryCharacter(
    saved.definition.id,
    saved.definition.id,
  );
  expect(repeated.references.gwen.versions).toHaveLength(1);
  expect(activeVersion(first.references.gwen)).toBeDefined();
  const textOnly = newResource("character", "text-only");
  await saveResource(textOnly);
  const replaced = await selectLibraryCharacter("text-only", "gwen");
  expect(activeVersion(replaced.references.gwen)).toBeUndefined();
  expect(replaced.references.gwen.versions).toHaveLength(1);
  expect(replaced.characterDesigns!.gwen.referenceAssetIds).toEqual([]);
});

it("rolls back newly written images if the catalog rejects a case-colliding ID", async () => {
  await saveResource(await characterWithImage());
  const collision = await characterWithImage();
  collision.definition.id = "GWEN";
  await expect(saveResource(collision)).rejects.toThrow();
  expect(
    await readdir(path.join(context.root, "characters/assets")),
  ).toHaveLength(1);
});
