import { mkdir, readdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { idSchema } from "../../shared/scriptSchema";
import { atomicWrite } from "../projects/atomicWrite";

export async function readJson<T>(
  file: string,
  schema: z.ZodType<T>,
  fallback: T,
): Promise<T> {
  try {
    return schema.parse(JSON.parse(await readFile(file, "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}
export async function readCatalog<T>(
  folder: string,
  schema: z.ZodType<T>,
  getId: (value: T) => string,
): Promise<T[]> {
  let files: string[];
  try {
    files = await readdir(folder);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  const entries = [];
  for (const file of files.filter((name) => name.endsWith(".json")).sort()) {
    const entry = schema.parse(
      JSON.parse(await readFile(path.join(folder, file), "utf8")),
    );
    if (file !== `${idSchema.parse(getId(entry))}.json`)
      throw Error("Имя файла не совпадает с ID записи библиотеки");
    entries.push(entry);
  }
  return entries;
}
export async function writeCatalog(folder: string, id: string, entry: unknown) {
  idSchema.parse(id);
  await mkdir(folder, { recursive: true });
  const filename = `${id}.json`;
  if (
    (await readdir(folder)).some(
      (name) =>
        name.toLowerCase() === filename.toLowerCase() && name !== filename,
    )
  )
    throw Error("Запись с таким ID в другом регистре уже существует");
  await atomicWrite(
    path.join(folder, filename),
    JSON.stringify(entry, null, 2),
  );
}
export async function removeCatalog(folder: string, id: string) {
  idSchema.parse(id);
  await unlink(path.join(folder, `${id}.json`));
}
