import { dialog } from "electron";
import { readFile, stat } from "node:fs/promises";
import {
  resourceFileSchema,
  type ResourceFile,
} from "../../shared/resourceSchema";
import { atomicWrite } from "../projects/atomicWrite";
import path from "node:path";
import { solutionDescriptionSchema } from "../../shared/resourceSchema";
import { combineSolutionImages } from "../../shared/solutionImport";
import { encodeReference } from "./resourceTransfer";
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
  const raw = JSON.parse(
    (await readFile(filename, "utf8")).replace(/^\uFEFF/, ""),
  );
  if (raw?.kind !== "solution" || !Object.hasOwn(raw, "references"))
    return resourceFileSchema.parse(raw);
  const description = solutionDescriptionSchema.parse(raw);
  const picked = await dialog.showOpenDialog({
    title: `Изображения: ${description.references.map((reference) => reference.filename).join(", ")}`,
    filters: [
      { name: "Изображения", extensions: ["png", "jpg", "jpeg", "webp"] },
    ],
    properties: ["openFile", "multiSelections"],
  });
  if (picked.canceled) return null;
  const images = [];
  for (const file of picked.filePaths) {
    if ((await stat(file)).size > 100 * 1024 * 1024)
      throw Error("Файл превышает 100 МБ");
    images.push({
      filename: path.basename(file),
      dataUrl: await encodeReference(await readFile(file)),
    });
  }
  return combineSolutionImages(description, images);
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
