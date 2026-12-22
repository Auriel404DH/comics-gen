import { app, ipcMain, dialog } from "electron";
import { mkdir, readFile, copyFile, writeFile, stat } from "node:fs/promises";
import { decodeImage } from "../assets/imageInfo";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { defaultStyle, type Style, type Asset } from "../../shared/model";
import { styleSchema } from "../../shared/scriptSchema";
import { atomicWrite } from "../projects/atomicWrite";
import { repository, requireRoot, activeRoot } from "../projects/projectIpc";
type Entry = { style: Style; assets: Record<string, Asset> };
const root = () => path.join(app.getPath("userData"), "styles");
async function load(): Promise<Entry[]> {
  try {
    return JSON.parse(
      await readFile(path.join(root(), "library.json"), "utf8"),
    );
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    return ["Ink Comic", "Flat Color", "Watercolor"].map((name, i) => ({
      style: {
        ...defaultStyle(),
        id: `preset-${i}`,
        name,
        description: [
          "Bold ink outlines, warm limited palette, cinematic comic book illustration.",
          "Clean flat colors, geometric shapes, expressive cartoon illustration.",
          "Soft watercolor washes, paper texture, gentle natural light.",
        ][i],
      },
      assets: {},
    }));
  }
}
export function registerStyleIpc() {
  ipcMain.handle("styles:list", async () => {
    return (await load()).map((e) => e.style);
  });
  ipcMain.handle("styles:save", async (_e, raw: Style) => {
    const style = styleSchema.parse(raw);
    const entries = await load();
    const assets: Record<string, Asset> = {};
    await mkdir(path.join(root(), "assets"), { recursive: true });
    if (style.exampleAssetIds.length) {
      const p = activeRoot ? await repository.load(requireRoot()) : undefined;
      for (const id of style.exampleAssetIds) {
        const a = p?.assets[id];
        if (!a) {
          const existing = entries.find((e) => e.style.id === style.id)?.assets[
            id
          ];
          if (existing) {
            assets[id] = existing;
            continue;
          }
          throw Error("Пример стиля не найден");
        }
        await copyFile(
          path.join(requireRoot(), a.previewPath ?? a.path),
          path.join(root(), "assets", `${id}.png`),
        );
        assets[id] = {
          ...a,
          path: `assets/${id}.png`,
          previewPath: undefined,
          thumbnailPath: undefined,
        };
      }
    }
    const filtered = entries.filter((e) => e.style.id !== style.id);
    filtered.push({ style, assets });
    await atomicWrite(
      path.join(root(), "library.json"),
      JSON.stringify(filtered, null, 2),
    );
  });
  ipcMain.handle("styles:select", async (_e, id: string) => {
    const p = await repository.load(requireRoot());
    if (p.styleLocked) throw Error("Стиль комикса зафиксирован");
    const entry = (await load()).find((e) => e.style.id === id);
    if (!entry) throw Error("Стиль не найден");
    for (const a of Object.values(entry.assets)) {
      await copyFile(
        path.join(root(), a.path),
        path.join(requireRoot(), a.path),
      );
      p.assets[a.id] = a;
    }
    p.style = structuredClone(entry.style);
    p.revision++;
    await repository.save(requireRoot(), p);
    return p;
  });
  ipcMain.handle("styles:example", async (_e, raw: Style) => {
    const style = styleSchema.parse(raw);
    const r = await dialog.showOpenDialog({
      title: "Добавить пример стиля",
      filters: [
        { name: "Изображения", extensions: ["png", "jpg", "jpeg", "webp"] },
      ],
      properties: ["openFile"],
    });
    if (r.canceled) return style;
    if ((await stat(r.filePaths[0])).size > 100 * 1024 * 1024)
      throw Error("Файл превышает 100 МБ");
    const { image, size } = decodeImage(await readFile(r.filePaths[0]));
    const id = randomUUID();
    await mkdir(path.join(root(), "assets"), { recursive: true });
    await writeFile(path.join(root(), "assets", `${id}.png`), image.toPNG());
    const entries = await load(),
      existing = entries.find((e) => e.style.id === style.id);
    const a: Asset = {
      id,
      path: `assets/${id}.png`,
      mime: "image/png",
      width: size.width,
      height: size.height,
    };
    style.exampleAssetIds.push(id);
    const assets = { ...existing?.assets, [id]: a };
    await atomicWrite(
      path.join(root(), "library.json"),
      JSON.stringify(
        [...entries.filter((e) => e.style.id !== style.id), { style, assets }],
        null,
        2,
      ),
    );
    return style;
  });
  ipcMain.handle(
    "styles:read-example",
    async (_e, styleId: string, id: string) => {
      const entry = (await load()).find((e) => e.style.id === styleId),
        a = entry?.assets[id];
      if (!a || !/^assets\/[A-Za-z0-9_-]+\.png$/.test(a.path))
        throw Error("Пример не найден");
      return `data:image/png;base64,${(await readFile(path.join(root(), a.path))).toString("base64")}`;
    },
  );
}
