import { ipcMain, dialog, nativeImage } from "electron";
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
import { repository, requireRoot } from "../projects/projectIpc";
import type { Asset } from "../../shared/model";
export async function resolveAsset(relative: string): Promise<string> {
  const root = await realpath(requireRoot());
  const target = await realpath(path.resolve(root, relative));
  if (!target.toLowerCase().startsWith((root + path.sep).toLowerCase()))
    throw Error("Ресурс находится за пределами проекта");
  return target;
}
export function registerAssetIpc() {
  ipcMain.handle(
    "asset:import",
    async (_e, file?: { name: string; bytes: Uint8Array }) => {
      let bytes: Buffer, name: string;
      if (file) {
        bytes = Buffer.from(file.bytes);
        name = file.name;
      } else {
        const r = await dialog.showOpenDialog({
          filters: [
            { name: "Изображения", extensions: ["png", "jpg", "jpeg", "webp"] },
          ],
          properties: ["openFile"],
        });
        if (r.canceled) return null;
        name = path.basename(r.filePaths[0]);
        if ((await stat(r.filePaths[0])).size > 100 * 1024 * 1024)
          throw Error("Файл превышает 100 МБ");
        bytes = await readFile(r.filePaths[0]);
      }
      if (bytes.length > 100 * 1024 * 1024)
        throw Error("Файл превышает 100 МБ");
      const ext = bytes
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        ? "png"
        : bytes[0] === 255 && bytes[1] === 216
          ? "jpg"
          : bytes.toString("ascii", 0, 4) === "RIFF" &&
              bytes.toString("ascii", 8, 12) === "WEBP"
            ? "webp"
            : null;
      if (!ext) throw Error("Поддерживаются только PNG, JPEG, WebP");
      const image = nativeImage.createFromBuffer(bytes);
      if (image.isEmpty()) throw Error("Не удалось прочитать изображение");
      const size = image.getSize();
      if (size.width * size.height > 40_000_000)
        throw Error("Изображение превышает 40 мегапикселей");
      const id = randomUUID(),
        folder = path.join(requireRoot(), "assets");
      await mkdir(folder, { recursive: true });
      const asset: Asset = {
        id,
        path: `assets/${id}.${ext}`,
        previewPath: `assets/${id}-preview.png`,
        thumbnailPath: `assets/${id}-thumb.png`,
        mime: `image/${ext === "jpg" ? "jpeg" : ext}`,
        width: size.width,
        height: size.height,
      };
      await writeFile(path.join(requireRoot(), asset.path), bytes);
      await writeFile(
        path.join(requireRoot(), asset.previewPath!),
        image.toPNG(),
      );
      await writeFile(
        path.join(requireRoot(), asset.thumbnailPath!),
        image.resize({ width: 200 }).toPNG(),
      );
      return asset;
    },
  );
  ipcMain.handle("asset:read", async (_e, a: Asset, original = false) => {
    const file = await resolveAsset(
      original ? a.path : (a.previewPath ?? a.path),
    );
    const data = await readFile(file);
    return `data:${original ? a.mime : a.previewPath ? "image/png" : a.mime};base64,${data.toString("base64")}`;
  });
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
      manifest.push({ id, file: `refs/${filename}` });
    }
    await writeFile(
      path.join(destination, "references.json"),
      JSON.stringify(manifest, null, 2),
    );
  });
}
