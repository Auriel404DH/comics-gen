import { app, ipcMain } from "electron";
import { mkdir, readFile, copyFile } from "node:fs/promises";
import path from "node:path";
import { defaultStyle, type Style, type Asset } from "../../shared/model";
import { styleSchema } from "../../shared/scriptSchema";
import { atomicWrite } from "../projects/atomicWrite";
import { repository, requireRoot } from "../projects/projectIpc";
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
      const p = await repository.load(requireRoot());
      for (const id of style.exampleAssetIds) {
        const a = p.assets[id];
        if (!a) {const existing=entries.find(e=>e.style.id===style.id)?.assets[id];if(existing){assets[id]=existing;continue;}throw Error("Пример стиля не найден");}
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
}
