import { expect, it } from "vitest";
import { createProject, makeFrame, makePage } from "../../shared/model";
import { preparePrompt } from "./promptHistory";
import { addVariant } from "../frames/variantCommands";
import { purgeTrash, trashEntity } from "../projects/trashCommands";
import { projectSchema } from "../../shared/projectSchema";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { ProjectRepository } from "../../main/projects/projectRepository";
import {
  writeProjectArchive,
  readProjectArchive,
} from "../../main/projects/projectArchive";

function fixture() {
  const p = createProject();
  p.pages = [makePage("page", ["f"])];
  p.frames.f = makeFrame({
    id: "f",
    action: "Wait",
    composition: "Side view",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  p.assets.old = {
    id: "old",
    path: "assets/old.png",
    mime: "image/png",
    width: 100,
    height: 100,
  };
  p.frames.f.variants = [
    {
      id: "old-v",
      assetId: "old",
      crop: { scale: 1, offsetX: 0, offsetY: 0 },
      lettering: [],
    },
  ];
  p.frames.f.activeVariantId = "old-v";
  return p;
}
const config = {
  mode: "refine" as const,
  notes: "Fix the sleeve",
  referenceIds: [],
  detail: "balanced" as const,
};
it("keeps prepared and user-confirmed sent text distinct and avoids duplicate history entries", () => {
  const p = preparePrompt(fixture(), "f", "Prepared text", config, true);
  const record = p.frames.f.promptHistory![0];
  expect(record.sentText).toBeUndefined();
  expect(record.parentVariantId).toBe("old-v");
  expect(record.references[0]).toMatchObject({
    assetId: "old",
    role: "previous-variant",
  });
  const again = preparePrompt(p, "f", "Prepared text", config, true);
  expect(again.frames.f.promptHistory).toHaveLength(1);
  const reloaded = projectSchema.parse(JSON.parse(JSON.stringify(again)));
  expect(
    preparePrompt(reloaded, "f", "Prepared text", config, true).frames.f
      .promptHistory,
  ).toHaveLength(1);
  const confirmed = preparePrompt(
    again,
    "f",
    "Prepared text",
    config,
    true,
    "Actually sent text",
  );
  expect(confirmed.frames.f.promptHistory).toHaveLength(2);
  expect(confirmed.frames.f.promptHistory!.at(-1)!.sentText).toBe(
    "Actually sent text",
  );
});
it("attaches an immutable prepared snapshot to a variant even after later draft and style edits", () => {
  const p = preparePrompt(fixture(), "f", "Prepared text", config, true);
  const style = structuredClone(p.style);
  p.style.description = "A later style";
  p.frames.f.prompt.text = "Later draft";
  p.frames.f.prompt.sourceRevision = -1;
  const next = addVariant(p, "f", {
    id: "new",
    path: "assets/new.png",
    mime: "image/png",
    width: 100,
    height: 100,
  });
  const imported = next.frames.f.variants.at(-1)!;
  expect(imported.generation!.prompt!.text).toBe("Prepared text");
  expect(imported.generation!.prompt!.style).toEqual(style);
  expect(imported.generation!.staleAtImport).toBe(true);
  const roundTrip = projectSchema.parse(JSON.parse(JSON.stringify(next)));
  expect(roundTrip.frames.f.variants.at(-1)!.generation).toEqual(
    imported.generation,
  );
});
it("retains reference assets used only in prompt history and generation metadata", () => {
  let p = preparePrompt(fixture(), "f", "Prepared text", config, true);
  p = addVariant(p, "f", {
    id: "new",
    path: "assets/new.png",
    mime: "image/png",
    width: 100,
    height: 100,
  });
  p = trashEntity(p, "variant", "old-v");
  p = purgeTrash(p, [p.trash[0].id]);
  expect(p.assets.old).toBeDefined();
  expect(projectSchema.safeParse(p).success).toBe(true);
});
it("does not invent a generation prompt for an image imported without a prepared draft", () => {
  const next = addVariant(fixture(), "f", {
    id: "new",
    path: "assets/new.png",
    mime: "image/png",
    width: 100,
    height: 100,
  });
  expect(next.frames.f.variants.at(-1)!.generation!.prompt).toBeUndefined();
});
it("keeps history and its reference files when exporting and reopening a project archive", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-prompt-history-"));
  try {
    const p = preparePrompt(
      fixture(),
      "f",
      "Archived preparation",
      config,
      true,
      "Confirmed sent text",
    );
    const folder = path.join(root, "source");
    await new ProjectRepository().create(folder, p);
    const png = await sharp({
      create: {
        width: 1,
        height: 1,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .png()
      .toBuffer();
    await writeFile(path.join(folder, "assets/old.png"), png);
    await writeProjectArchive(folder, path.join(root, "project.comicproj"));
    const restored = await readProjectArchive(
      path.join(root, "project.comicproj"),
      path.join(root, "restored"),
    );
    expect(restored.frames.f.promptHistory).toEqual(p.frames.f.promptHistory);
    expect(restored.assets.old).toBeDefined();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
