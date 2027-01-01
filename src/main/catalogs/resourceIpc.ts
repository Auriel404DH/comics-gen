import { dialog, ipcMain } from "electron";
import { registerProjectResourceIpc } from "./projectResources";
import { readFile, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  resourceFileSchema,
  copyResource,
  type ResourceFile,
  type ResourceKind,
  type LibraryItem,
} from "../../shared/resourceSchema";
import {
  listStyleEntries,
  removeStyleDefinition,
} from "../styles/styleRepository";
import {
  listCharacterEntries,
  removeCharacterDefinition,
  selectLibraryCharacter,
} from "./characterRepository";
import {
  readResource,
  saveResource,
  encodeReference,
} from "./resourceTransfer";
import { registerCharacterVariantIpc } from "./characterVariantIpc";
import { readResourceFile, writeResourceFile } from "./resourceDialogs";
import { registerStyleEvolutionIpc } from "./styleEvolutionIpc";

import {
  listSolutionEntries,
  removeSolutionDefinition,
  selectLibrarySolution,
  getSolutionEntry,
  solutionHistory,
} from "./solutionRepository";
import { idSchema } from "../../shared/scriptSchema";

const kindSchema = z.enum(["style", "character", "solution"]);
async function listResources(
  kind: ResourceKind,
  includeHidden = false,
): Promise<LibraryItem[]> {
  if (kind === "solution")
    return (await listSolutionEntries()).map((entry) => ({
      kind,
      id: entry.solution.id,
      name: entry.solution.name,
      description: entry.solution.description,
      solution: entry.solution,
    }));
  if (kind === "style")
    return (await listStyleEntries(includeHidden)).map((entry) => ({
      kind,
      id: entry.style.id,
      name: entry.style.name,
      description: entry.style.description,
      builtIn: entry.builtIn,
    }));
  return (await listCharacterEntries()).map((entry) => ({
    kind,
    id: entry.character.id,
    name: entry.character.name,
    description: entry.character.description,
  }));
}
async function limitedRead(file: string) {
  if ((await stat(file)).size > 100 * 1024 * 1024)
    throw Error("Файл превышает 100 МБ");
  return readFile(file);
}
async function resolveConflict(
  file: ResourceFile,
  originalId?: string,
): Promise<ResourceFile | null> {
  const kind = file.kind;
  const duplicate = (await listResources(kind, true)).find(
    (item) => item.id.toLowerCase() === file.definition.id.toLowerCase(),
  );
  if (!duplicate) return file;
  if (duplicate.id === originalId && duplicate.id === file.definition.id)
    return file;
  const choice = await dialog.showMessageBox({
    type: "question",
    message: "Запись с таким ID уже есть",
    detail:
      "Копия сохранит обе записи. Замена изменит только библиотеку, не проекты.",
    buttons: ["Создать копию", "Заменить", "Отмена"],
    defaultId: 0,
    cancelId: 2,
  });
  if (choice.response === 2) return null;
  if (choice.response === 0 || duplicate.builtIn)
    return copyResource(file, randomUUID());
  file.definition.id = duplicate.id;
  return file;
}
async function importResource(kind: ResourceKind) {
  const file = await readResourceFile("Импорт JSON в библиотеку");
  if (!file) return null;
  if (file.kind !== kind)
    throw Error("Тип JSON не соответствует открытой библиотеке");
  const resolved = await resolveConflict(file);
  return resolved ? saveResource(resolved) : null;
}
async function addExample(raw: unknown, variantId?: string) {
  const file = resourceFileSchema.parse(raw);
  const result = await dialog.showOpenDialog({
    title: "Добавить референс",
    filters: [
      { name: "Изображения", extensions: ["png", "jpg", "jpeg", "webp"] },
    ],
    properties: ["openFile", "multiSelections"],
  });
  if (result.canceled) return file;
  for (const filename of result.filePaths) {
    const id = randomUUID();
    file.images.push({
      id,
      dataUrl: await encodeReference(await limitedRead(filename)),
    });
    if (file.kind === "style") file.definition.exampleAssetIds.push(id);
    else if (file.kind === "character" && variantId) {
      const variant = file.definition.styleVariants?.find(
        (item) => item.id === variantId,
      );
      if (!variant) throw Error("Вариант персонажа не найден");
      variant.referenceAssetIds.push(id);
    } else file.definition.referenceAssetIds.push(id);
  }
  return resourceFileSchema.parse(file);
}
export function registerResourceIpc() {
  registerProjectResourceIpc();
  ipcMain.handle("solutions:history", async (_e, id: unknown) =>
    solutionHistory(await getSolutionEntry(idSchema.parse(id))).map((item) => ({
      id: item.solution.version!.id,
      number: item.solution.version!.number,
      createdAt: item.createdAt,
      note: item.note,
    })),
  );
  ipcMain.handle(
    "solutions:read-version",
    (_e, id: unknown, versionId: unknown) =>
      readResource("solution", idSchema.parse(id), idSchema.parse(versionId)),
  );
  ipcMain.handle("solutions:select", (_e, id: unknown, pageId: unknown) =>
    selectLibrarySolution(idSchema.parse(id), idSchema.parse(pageId)),
  );
  registerStyleEvolutionIpc();
  registerCharacterVariantIpc();
  ipcMain.handle("resources:list", (_e, kind: unknown) =>
    listResources(kindSchema.parse(kind)),
  );
  ipcMain.handle("resources:read", (_e, kind: unknown, id: string) =>
    readResource(kindSchema.parse(kind), id),
  );
  ipcMain.handle(
    "resources:save",
    async (_e, raw: unknown, originalId?: string, note: unknown = "") => {
      const resolved = await resolveConflict(
        resourceFileSchema.parse(raw),
        originalId,
      );
      return resolved
        ? saveResource(resolved, z.string().max(2000).parse(note))
        : null;
    },
  );
  ipcMain.handle("resources:example", (_e, raw: unknown, variantId?: string) =>
    addExample(raw, variantId),
  );
  ipcMain.handle("resources:import", (_e, kind: unknown) =>
    importResource(kindSchema.parse(kind)),
  );
  ipcMain.handle("resources:export", async (_e, kind: unknown, id: string) => {
    const file = await readResource(kindSchema.parse(kind), id);
    return writeResourceFile(file, `${file.definition.id}.${file.kind}.json`);
  });
  ipcMain.handle("resources:delete", async (_e, kind: unknown, id: string) => {
    const type = kindSchema.parse(kind);
    const file = (await listResources(type)).find((item) => item.id === id);
    if (!file) throw Error("Запись не найдена");
    const result = await dialog.showMessageBox({
      type: "question",
      message: `Удалить «${file.name}» из библиотеки?`,
      detail: "Копии в комиксах сохранятся.",
      buttons: ["Отмена", "Удалить"],
      defaultId: 0,
      cancelId: 0,
    });
    if (result.response !== 1) return false;
    if (type === "style") await removeStyleDefinition(id);
    else if (type === "solution") await removeSolutionDefinition(id);
    else await removeCharacterDefinition(id);
    return true;
  });
  ipcMain.handle("characters:select", (_e, id: string, targetId?: string) =>
    selectLibraryCharacter(id, targetId),
  );
}
