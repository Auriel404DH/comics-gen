import { app, ipcMain, dialog } from "electron";
import { mkdir, readFile, copyFile, writeFile, stat } from "node:fs/promises";
import { decodeImage } from "../assets/imageInfo";
import { randomUUID } from "node:crypto";
import path from "node:path";
import {
  defaultStyle,
  emptyVisual,
  type Style,
  type Asset,
} from "../../shared/model";
import { activateCharacterReferences } from "../../shared/characterVariants";
import { styleSchema } from "../../shared/scriptSchema";
import { atomicWrite } from "../projects/atomicWrite";
import { z } from "zod";
import {
  readCatalog,
  readJson,
  writeCatalog,
  removeCatalog,
} from "../catalogs/catalogFiles";
import {
  styleEntrySchema as entrySchema,
  nextStyleEntry,
  styleHistory,
  type StyleEntry,
} from "./styleHistory";
import { loadBuiltInStyles, installBuiltInReferences } from "./builtInStyles";
import {
  repository,
  requireRoot,
  activeRoot,
} from "../projects/projectSession";
import { libraryRoot, bundledStylesRoot } from "../dataPaths";

const stagedExamples = new Map<string, Asset>();
const root = () => path.join(libraryRoot(), "styles");
async function load(includeHidden = false): Promise<StyleEntry[]> {
  const folder = path.join(root(), "entries");
  const migrated = await readJson(
    path.join(root(), "entries-migrated.json"),
    z.boolean(),
    false,
  );
  if (!migrated) {
    let saved: StyleEntry[];
    try {
      saved = z
        .array(entrySchema)
        .parse(
          JSON.parse(await readFile(path.join(root(), "library.json"), "utf8")),
        );
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      saved = ["Ink Comic", "Flat Color", "Watercolor"].map((name, i) => ({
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
    const existing = await readCatalog(
      folder,
      entrySchema,
      (entry) => entry.style.id,
    );
    for (const entry of saved)
      if (!existing.some((item) => item.style.id === entry.style.id))
        await writeCatalog(folder, entry.style.id, entry);
    await atomicWrite(path.join(root(), "entries-migrated.json"), "true");
  }
  const saved = await readCatalog(
    folder,
    entrySchema,
    (entry) => entry.style.id,
  );
  const directory = bundledStylesRoot(
    app.isPackaged
      ? path.join(process.resourcesPath, "resources", "styles")
      : path.join(app.getAppPath(), "resources", "styles"),
  );
  const builtIns = await loadBuiltInStyles(directory);
  const ids = new Set(saved.map((entry) => entry.style.id));
  const entries = [
    ...(await Promise.all(
      builtIns
        .filter((style) => !ids.has(style.id))
        .map(async (style) => ({
          style,
          assets: await installBuiltInReferences(directory, root(), style),
          builtIn: true,
        })),
    )),
    ...saved,
  ];
  const hidden = await readJson(
    path.join(root(), "hidden.json"),
    z.array(z.string()),
    [],
  );
  return entries.filter(
    (entry) => includeHidden || !hidden.includes(entry.style.id),
  );
}
export const styleAssetRoot = root;
export const listStyleEntries = (includeHidden = false) => load(includeHidden);
export async function getStyleEntry(
  id: string,
  versionId?: string,
): Promise<StyleEntry> {
  const entry = (await load()).find((entry) => entry.style.id === id);
  if (!entry) throw Error("Стиль не найден");
  if (versionId) {
    const snapshot = styleHistory(entry).find(
      (item) => item.style.version?.id === versionId,
    );
    if (!snapshot) throw Error("Версия стиля не найдена");
    return snapshot;
  }
  return entry;
}
export function stageStyleAsset(asset: Asset) {
  stagedExamples.set(asset.id, asset);
}
let styleWrites: Promise<void> = Promise.resolve();
export function saveStyleDefinition(raw: unknown, note = "") {
  const style = styleSchema.parse(raw);
  const work = styleWrites
    .catch(() => {})
    .then(() => saveDefinition(style, note));
  styleWrites = work;
  return work;
}
async function saveDefinition(raw: unknown, note: string) {
  const style = styleSchema.parse(raw);
  const entries = await load(true);
  if (entries.find((entry) => entry.style.id === style.id)?.builtIn)
    throw Error(
      "Встроенный профиль доступен только для чтения. Создайте пользовательскую копию.",
    );
  const assets: Record<string, Asset> = {};
  await mkdir(path.join(root(), "assets"), { recursive: true });
  if (style.exampleAssetIds.length) {
    const p = activeRoot ? await repository.load(requireRoot()) : undefined;
    for (const id of style.exampleAssetIds) {
      const a = p?.assets[id];
      if (!a) {
        const existing =
          stagedExamples.get(id) ??
          entries.find((e) => e.assets[id])?.assets[id];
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
        editorPath: undefined,
      };
    }
  }
  const entry = nextStyleEntry(
    style,
    assets,
    entries.find((item) => item.style.id === style.id),
    note,
  );
  await writeCatalog(path.join(root(), "entries"), style.id, entry);
  await setHidden(style.id, false);
}
async function setHidden(id: string, value: boolean) {
  const hidden = await readJson(
    path.join(root(), "hidden.json"),
    z.array(z.string()),
    [],
  );
  await atomicWrite(
    path.join(root(), "hidden.json"),
    JSON.stringify(
      value
        ? [...new Set([...hidden, id])]
        : hidden.filter((item) => item !== id),
    ),
  );
}
export async function removeStyleDefinition(id: string) {
  const entry = await getStyleEntry(id);
  if (!entry.builtIn) await removeCatalog(path.join(root(), "entries"), id);
  await setHidden(id, true);
}
export function registerStyleIpc() {
  ipcMain.handle("styles:list", async () => {
    return (await load()).map((e) => ({ ...e.style, builtIn: !!e.builtIn }));
  });
  ipcMain.handle("styles:save", (_e, raw: Style) => saveStyleDefinition(raw));
  ipcMain.handle("styles:select", async (_e, id: string) => {
    const p = await repository.load(requireRoot());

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
    for (const [id, character] of Object.entries(p.characterDesigns ?? {})) {
      if (
        !character.styleVariants?.some(
          (variant) => variant.styleId === p.style.id,
        )
      )
        continue;
      const visual = p.references[id] ?? emptyVisual(id);
      activateCharacterReferences(visual, character, p.style.id);
      p.references[id] = visual;
    }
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
    const { image, size } = await decodeImage(await readFile(r.filePaths[0]));
    const id = randomUUID();
    await mkdir(path.join(root(), "assets"), { recursive: true });
    await writeFile(path.join(root(), "assets", `${id}.png`), image.toPNG());
    const a: Asset = {
      id,
      path: `assets/${id}.png`,
      mime: "image/png",
      width: size.width,
      height: size.height,
    };
    style.exampleAssetIds.push(id);
    stagedExamples.set(id, a);
    return style;
  });
  ipcMain.handle(
    "styles:read-example",
    async (_e, styleId: string, id: string) => {
      const entry = (await load()).find((e) => e.style.id === styleId),
        a = stagedExamples.get(id) ?? entry?.assets[id];
      if (!a || !/^assets\/[A-Za-z0-9_-]+\.png$/.test(a.path))
        throw Error("Пример не найден");
      return `data:image/png;base64,${(await readFile(path.join(root(), a.path))).toString("base64")}`;
    },
  );
}
