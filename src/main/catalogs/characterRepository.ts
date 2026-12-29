import { app } from "electron";
import { copyFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { characterSchema } from "../../shared/resourceSchema";
import { assetSchema } from "../../shared/projectSchema";
import { emptyVisual, uid, type Asset } from "../../shared/model";
import { repository, requireRoot } from "../projects/projectSession";
import { readCatalog, writeCatalog, removeCatalog } from "./catalogFiles";

const entrySchema = z.object({
  character: characterSchema,
  assets: z.record(z.string(), assetSchema),
});
export const characterRoot = () =>
  path.join(app.getPath("userData"), "characters");
export const listCharacterEntries = () =>
  readCatalog(
    path.join(characterRoot(), "entries"),
    entrySchema,
    (entry) => entry.character.id,
  );
export async function getCharacterEntry(id: string) {
  const entry = (await listCharacterEntries()).find(
    (entry) => entry.character.id === id,
  );
  if (!entry) throw Error("Персонаж не найден");
  return entry;
}
export async function saveCharacterDefinition(
  raw: unknown,
  assets: Record<string, Asset>,
) {
  const character = characterSchema.parse(raw);
  for (const id of character.referenceAssetIds)
    if (!assets[id]) throw Error("Референс персонажа не найден");
  await writeCatalog(path.join(characterRoot(), "entries"), character.id, {
    character,
    assets,
  });
}
export const removeCharacterDefinition = (id: string) =>
  removeCatalog(path.join(characterRoot(), "entries"), id);
export async function selectLibraryCharacter(id: string, targetId?: string) {
  const entry = await getCharacterEntry(id),
    p = await repository.load(requireRoot());
  const characterId = targetId ?? entry.character.id;
  if (targetId && !p.story.characters.some((c) => c.id === targetId))
    throw Error("Персонаж проекта не найден");
  if (
    !targetId &&
    [...p.story.characters, ...p.story.locations].some(
      (c) => c.id === characterId,
    )
  )
    throw Error("Такой ID уже есть в проекте. Выбери персонажа для замены.");
  for (const asset of Object.values(entry.assets)) {
    await copyFile(
      path.join(characterRoot(), asset.path),
      path.join(requireRoot(), asset.path),
    );
    p.assets[asset.id] = asset;
  }
  const snapshot = { ...structuredClone(entry.character), id: characterId };
  p.characterDesigns = { ...p.characterDesigns, [characterId]: snapshot };
  const narrative = {
    id: characterId,
    name: snapshot.name,
    description: snapshot.description,
  };
  p.story.characters = [
    ...p.story.characters.filter((c) => c.id !== characterId),
    narrative,
  ];
  if (p.script) p.script.story.characters = structuredClone(p.story.characters);
  const visual = p.references[characterId] ?? emptyVisual(characterId);
  visual.activeVersionId = undefined;
  for (const assetId of snapshot.referenceAssetIds) {
    let version = visual.versions.find(
      (candidate) => candidate.assetId === assetId,
    );
    if (!version) {
      version = {
        id: uid(),
        assetId,
        createdAt: new Date().toISOString(),
        approved: true,
      };
      visual.versions.push(version);
    }
    version.approved = true;
    visual.activeVersionId = version.id;
  }
  visual.pendingPromptId = undefined;
  p.references[characterId] = visual;
  p.revision++;
  await repository.save(requireRoot(), p);
  return p;
}
