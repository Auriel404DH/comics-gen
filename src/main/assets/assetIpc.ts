import { decodeImage } from "./imageInfo";
import { ipcMain, dialog } from "electron";
import {
  readFile,
  writeFile,
  mkdir,
  copyFile,
  stat,
  realpath,
} from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { repository, requireRoot } from "../projects/projectSession";
import type { Asset } from "../../shared/model";
export async function resolveAsset(relative: string): Promise<string> {
  const root = await realpath(requireRoot());
  const target = await realpath(path.resolve(root, relative));
  if (!target.toLowerCase().startsWith((root + path.sep).toLowerCase()))
    throw Error("Ресурс находится за пределами проекта");
  return target;
}
async function storeImage(bytes: Buffer): Promise<Asset> {
  const { ext, image, size } = await decodeImage(bytes);
  const id = randomUUID(),
    folder = path.join(requireRoot(), "assets");
  await mkdir(folder, { recursive: true });
  const asset: Asset = {
    id,
    path: `assets/${id}.${ext}`,
    previewPath: `assets/${id}-preview.png`,
    thumbnailPath: `assets/${id}-thumb.png`,
    editorPath: `assets/${id}-editor.png`,
    mime: `image/${ext === "jpg" ? "jpeg" : ext}`,
    width: size.width,
    height: size.height,
  };
  await writeFile(path.join(requireRoot(), asset.path), bytes);
  await writeFile(path.join(requireRoot(), asset.previewPath!), image.toPNG());
  await writeFile(
    path.join(requireRoot(), asset.thumbnailPath!),
    image.resize({ width: 200 }).toPNG(),
  );
  const ratio = Math.min(1, 2048 / Math.max(size.width, size.height));
  await writeFile(
    path.join(requireRoot(), asset.editorPath!),
    image
      .resize({
        width: Math.max(1, Math.round(size.width * ratio)),
        height: Math.max(1, Math.round(size.height * ratio)),
      })
      .toPNG(),
  );
  return asset;
}
export function registerAssetIpc() {
  ipcMain.handle(
    "asset:import",
    async (_e, file?: { name: string; bytes: Uint8Array }) => {
      let bytes: Buffer;
      if (file) {
        bytes = Buffer.from(file.bytes);
      } else {
        const r = await dialog.showOpenDialog({
          filters: [
            { name: "Изображения", extensions: ["png", "jpg", "jpeg", "webp"] },
          ],
          properties: ["openFile"],
        });
        if (r.canceled) return null;
        if ((await stat(r.filePaths[0])).size > 100 * 1024 * 1024)
          throw Error("Файл превышает 100 МБ");
        bytes = await readFile(r.filePaths[0]);
      }
      return storeImage(bytes);
    },
  );
  ipcMain.handle("asset:import-many", async () => {
    requireRoot();
    const result = await dialog.showOpenDialog({
      title: "Добавить страницы в порядке имён файлов",
      filters: [
        { name: "Изображения", extensions: ["png", "jpg", "jpeg", "webp"] },
      ],
      properties: ["openFile", "multiSelections"],
    });
    if (result.canceled) return [];
    const assets: Asset[] = [];
    for (const file of result.filePaths.sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    )) {
      if ((await stat(file)).size > 100 * 1024 * 1024)
        throw Error("Файл превышает 100 МБ");
      const bytes = await readFile(file);
      await decodeImage(bytes);
    }
    for (const file of result.filePaths)
      assets.push(await storeImage(await readFile(file)));
    return assets;
  });
  ipcMain.handle(
    "asset:read",
    async (_e, a: Asset, original = false, small = false) => {
      const file = await resolveAsset(
        original
          ? a.path
          : small
            ? (a.editorPath ?? a.thumbnailPath ?? a.previewPath ?? a.path)
            : (a.previewPath ?? a.path),
      );
      const data = await readFile(file);
      return `data:${original ? a.mime : a.previewPath ? "image/png" : a.mime};base64,${data.toString("base64")}`;
    },
  );
  ipcMain.handle("asset:original", async (_e, id: string) => {
    const p = await repository.load(requireRoot()),
      a = p.assets[id];
    if (!a) throw Error("Картинка не найдена");
    const r = await dialog.showSaveDialog({
      defaultPath: path.basename(a.path),
    });
    if (r.filePath && !r.canceled)
      await copyFile(await resolveAsset(a.path), r.filePath);
  });
  ipcMain.handle("prompt:bundle", async (_e, text: string, ids: string[]) => {
    z.string().parse(text);
    z.array(z.string().regex(/^[A-Za-z0-9_-]+$/)).parse(ids);
    const r = await dialog.showOpenDialog({
      title: "Папка для запроса и референсов",
      properties: ["openDirectory", "createDirectory"],
    });
    if (r.canceled) return;
    const destination = path.join(r.filePaths[0], `request-${Date.now()}`);
    await mkdir(path.join(destination, "refs"), { recursive: true });
    const p = await repository.load(requireRoot());
    await writeFile(path.join(destination, "prompt.txt"), text, "utf8");
    const manifest = [];
    for (const id of [...new Set(ids)]) {
      const a = p.assets[id];
      if (!a) throw Error(`Референс ${id} не найден`);
      const filename = `${id}${path.extname(a.previewPath ?? a.path)}`;
      await copyFile(
        await resolveAsset(a.previewPath ?? a.path),
        path.join(destination, "refs", filename),
      );
      manifest.push({
        id,
        file: `refs/${filename}`,
      });
    }
    await writeFile(
      path.join(destination, "references.json"),
      JSON.stringify(manifest, null, 2),
    );
  });
}
