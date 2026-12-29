import { dialog, ipcMain } from "electron";
import { readFile, stat } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  resourceFileSchema,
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
import { atomicWrite } from "../projects/atomicWrite";

const kindSchema = z.enum(["style", "character"]);
async function listResources(
  kind: ResourceKind,
  includeHidden = false,
): Promise<LibraryItem[]> {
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
  if (
    duplicate &&
    (duplicate.id !== originalId || duplicate.id !== file.definition.id)
  ) {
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
    if (choice.response === 0 || duplicate.builtIn) {
      file.definition.id = randomUUID();
      file.definition.name += " copy";
      if (file.kind === "style" && file.definition.profile)
        file.definition.profile.id = file.definition.id;
    } else file.definition.id = duplicate.id;
  }
  return file;
}
async function importResource(kind: ResourceKind) {
  const result = await dialog.showOpenDialog({
    title: "Импорт JSON в библиотеку",
    filters: [{ name: "JSON", extensions: ["json"] }],
    properties: ["openFile"],
  });
  if (result.canceled) return null;
  const file = resourceFileSchema.parse(
    JSON.parse(
      (await limitedRead(result.filePaths[0]))
        .toString("utf8")
        .replace(/^\uFEFF/, ""),
    ),
  );
  if (file.kind !== kind)
    throw Error("Тип JSON не соответствует открытой библиотеке");
  const resolved = await resolveConflict(file);
  return resolved ? saveResource(resolved) : null;
}
async function addExample(raw: unknown) {
  const file = resourceFileSchema.parse(raw);
  const result = await dialog.showOpenDialog({
    title: "Добавить референс",
    filters: [
      { name: "Изображения", extensions: ["png", "jpg", "jpeg", "webp"] },
    ],
    properties: ["openFile"],
  });
  if (result.canceled) return file;
  const id = randomUUID();
  file.images.push({
    id,
    dataUrl: await encodeReference(await limitedRead(result.filePaths[0])),
  });
  if (file.kind === "style") file.definition.exampleAssetIds.push(id);
  else file.definition.referenceAssetIds.push(id);
  return resourceFileSchema.parse(file);
}
export function registerResourceIpc() {
  ipcMain.handle("resources:list", (_e, kind: unknown) =>
    listResources(kindSchema.parse(kind)),
  );
  ipcMain.handle("resources:read", (_e, kind: unknown, id: string) =>
    readResource(kindSchema.parse(kind), id),
  );
  ipcMain.handle(
    "resources:save",
    async (_e, raw: unknown, originalId?: string) => {
      const resolved = await resolveConflict(
        resourceFileSchema.parse(raw),
        originalId,
      );
      return resolved ? saveResource(resolved) : null;
    },
  );
  ipcMain.handle("resources:example", (_e, raw: unknown) => addExample(raw));
  ipcMain.handle("resources:import", (_e, kind: unknown) =>
    importResource(kindSchema.parse(kind)),
  );
  ipcMain.handle("resources:export", async (_e, kind: unknown, id: string) => {
    const file = await readResource(kindSchema.parse(kind), id);
    const result = await dialog.showSaveDialog({
      defaultPath: `${file.definition.id}.${file.kind}.json`,
      filters: [{ name: "JSON", extensions: ["json"] }],
    });
    if (result.canceled || !result.filePath) return false;
    await atomicWrite(result.filePath, JSON.stringify(file, null, 2));
    return true;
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
    else await removeCharacterDefinition(id);
    return true;
  });
  ipcMain.handle("characters:select", (_e, id: string, targetId?: string) =>
    selectLibraryCharacter(id, targetId),
  );
}
