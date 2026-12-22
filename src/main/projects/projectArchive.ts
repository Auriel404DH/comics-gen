import { createReadStream, createWriteStream } from "node:fs";
import {
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  stat,
  realpath,
} from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { Transform } from "node:stream";
import { crc32 } from "node:zlib";
import yauzl from "yauzl";
import yazl from "yazl";
import { ProjectRepository } from "./projectRepository";
import { projectSchema } from "../../shared/projectSchema";
import type { Project } from "../../shared/model";
import sharp from "sharp";
export function validateArchivePath(name: string) {
  if (
    !name ||
    name.includes("\\") ||
    name.includes(":") ||
    name.startsWith("/") ||
    name.split("/").some((s) => s === ".." || s === "." || s === "")
  )
    throw Error(`Небезопасный путь архива: ${name}`);
  if (
    name !== "manifest.json" &&
    !name.startsWith("assets/") &&
    !name.startsWith("fonts/")
  )
    throw Error(`Неизвестный файл архива: ${name}`);
}
export async function writeProjectArchive(root: string, destination: string) {
  const p = await new ProjectRepository().load(root);
  const zip = new yazl.ZipFile();
  const files = [
    ...new Set(
      Object.values(p.assets).flatMap((a) =>
        [a.path, a.previewPath, a.thumbnailPath, a.editorPath].filter(
          (s): s is string => !!s,
        ),
      ),
    ),
  ];
  zip.addBuffer(Buffer.from(JSON.stringify(p, null, 2)), "manifest.json");
  const canonical = await realpath(root);
  for (const relative of files) {
    validateArchivePath(relative);
    const source = await realpath(path.join(root, relative));
    if (!source.toLowerCase().startsWith((canonical + path.sep).toLowerCase()))
      throw Error("Ресурс вне проекта");
    zip.addFile(source, relative);
  }
  const temp = `${destination}.tmp`;
  try {
    const done = pipeline(zip.outputStream, createWriteStream(temp));
    zip.end();
    await done;
    await rename(temp, destination);
  } finally {
    await rm(temp, { force: true });
  }
}
export async function readProjectArchive(
  source: string,
  destination: string,
  validateImage: (file: string) => Promise<void> = async (file) => {
    if ((await stat(file)).size > 100 * 1024 * 1024)
      throw Error("Изображение превышает 100 МБ");
    const bytes = await readFile(file);
    const image = sharp(bytes, {
      limitInputPixels: 40_000_000,
      failOn: "error",
    });
    const metadata = await image.metadata();
    if (!["png", "jpeg", "webp"].includes(metadata.format ?? ""))
      throw Error("Неподдерживаемое изображение в архиве");
    await image.raw().toBuffer();
  },
): Promise<Project> {
  try {
    await stat(destination);
    throw Error("Для открытия архива выберите новую папку");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  await mkdir(path.dirname(destination), { recursive: true });
  const temp = await mkdtemp(
    path.join(path.dirname(destination), ".comic-import-"),
  );
  try {
    await new Promise<void>((resolve, reject) => {
      yauzl.open(
        source,
        { lazyEntries: true, autoClose: true },
        (error, zip) => {
          if (error || !zip) {
            reject(error);
            return;
          }
          let count = 0,
            total = 0;
          const seen = new Set<string>();
          let failed = false;
          const fail = (e: unknown) => {
            if (failed) return;
            failed = true;
            zip.close();
            reject(e);
          };
          zip.on("error", fail);
          zip.on("end", () => {
            if (!failed) resolve();
          });
          zip.on("entry", (entry) => {
            void (async () => {
              if (entry.fileName.endsWith("/")) {
                zip.readEntry();
                return;
              }
              validateArchivePath(entry.fileName);
              const normalized = entry.fileName.toLowerCase();
              if (seen.has(normalized))
                throw Error("Повторяющийся файл архива");
              seen.add(normalized);
              if (((entry.externalFileAttributes >>> 16) & 0xf000) === 0xa000)
                throw Error("Ссылки в архиве не поддерживаются");
              count++;
              total += entry.uncompressedSize;
              if (count > 10000 || total > 10 * 1024 ** 3)
                throw Error("Архив превышает лимит распаковки");
              const target = path.join(temp, entry.fileName);
              await mkdir(path.dirname(target), { recursive: true });
              const input = await new Promise<NodeJS.ReadableStream>(
                (res, rej) =>
                  zip.openReadStream(entry, (e, s) => (e ? rej(e) : res(s!))),
              );
              let checksum = 0,
                size = 0;
              const verify = new Transform({
                transform(chunk: Buffer, _encoding, callback) {
                  size += chunk.length;
                  if (size > entry.uncompressedSize) {
                    callback(Error("Размер записи ZIP не совпадает"));
                    return;
                  }
                  checksum = crc32(chunk, checksum);
                  callback(null, chunk);
                },
              });
              await pipeline(
                input,
                verify,
                createWriteStream(target, { flags: "wx" }),
              );
              if (checksum !== entry.crc32 || size !== entry.uncompressedSize)
                throw Error("Повреждённая запись ZIP");
              zip.readEntry();
            })().catch(fail);
          });
          zip.readEntry();
        },
      );
    });
    const p = projectSchema.parse(
      JSON.parse(await readFile(path.join(temp, "manifest.json"), "utf8")),
    );
    for (const a of Object.values(p.assets))
      for (const relative of [
        a.path,
        a.previewPath,
        a.thumbnailPath,
        a.editorPath,
      ])
        if (relative) {
          validateArchivePath(relative);
          await stat(path.join(temp, relative));
          if (validateImage) await validateImage(path.join(temp, relative));
        }
    await rename(temp, destination);
    return p;
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
