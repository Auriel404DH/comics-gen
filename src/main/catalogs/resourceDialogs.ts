import { dialog } from "electron";
import { readFile, stat } from "node:fs/promises";
import {
  resourceFileSchema,
  type ResourceFile,
} from "../../shared/resourceSchema";
import { atomicWrite } from "../projects/atomicWrite";
export async function readResourceFile(title: string) {
  const result = await dialog.showOpenDialog({
    title,
    filters: [{ name: "JSON", extensions: ["json"] }],
    properties: ["openFile"],
  });
  if (result.canceled) return null;
  const filename = result.filePaths[0];
  if ((await stat(filename)).size > 100 * 1024 * 1024)
    throw Error("Файл превышает 100 МБ");
  return resourceFileSchema.parse(
    JSON.parse((await readFile(filename, "utf8")).replace(/^\uFEFF/, "")),
  );
}
export async function writeResourceFile(
  file: ResourceFile,
  defaultPath: string,
) {
  const result = await dialog.showSaveDialog({
    defaultPath,
    filters: [{ name: "JSON", extensions: ["json"] }],
  });
  if (result.canceled || !result.filePath) return false;
  await atomicWrite(result.filePath, JSON.stringify(file, null, 2));
  return true;
}
