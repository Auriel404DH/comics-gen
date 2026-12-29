import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import { styleHistory } from "../styles/styleHistory";
import { characterAssetIds } from "../../shared/characterVariants";
import type { Asset } from "../../shared/model";
import {
  resourceFileSchema,
  type ResourceFile,
} from "../../shared/resourceSchema";
import {
  characterRoot,
  getCharacterEntry,
  listCharacterEntries,
  saveCharacterDefinition,
} from "./characterRepository";
import {
  getStyleEntry,
  listStyleEntries,
  saveStyleDefinition,
  stageStyleAsset,
  styleAssetRoot,
} from "../styles/styleRepository";

const resourceAssetIds = (file: ResourceFile) =>
  file.kind === "style"
    ? file.definition.exampleAssetIds
    : characterAssetIds(file.definition);
function normalizeReference(bytes: Buffer) {
  return sharp(bytes, { limitInputPixels: 40_000_000 })
    .autoOrient()
    .resize({
      width: 2048,
      height: 2048,
      fit: "inside",
      withoutEnlargement: true,
    })
    .png()
    .toBuffer({ resolveWithObject: true });
}
export async function encodeReference(bytes: Buffer) {
  const { data } = await normalizeReference(bytes);
  return `data:image/png;base64,${data.toString("base64")}`;
}
export async function readResource(
  kind: ResourceFile["kind"],
  id: string,
  versionId?: string,
): Promise<ResourceFile> {
  let entry =
    kind === "style" ? await getStyleEntry(id) : await getCharacterEntry(id);
  if (versionId && "style" in entry) {
    const snapshot = styleHistory(entry).find(
      (item) => item.style.version?.id === versionId,
    );
    if (!snapshot) throw Error("Версия стиля не найдена");
    entry = snapshot;
  }
  const definition = "style" in entry ? entry.style : entry.character;
  const folder = kind === "style" ? styleAssetRoot() : characterRoot();
  const ids =
    "exampleAssetIds" in definition
      ? definition.exampleAssetIds
      : characterAssetIds(definition);
  const images = [];
  for (const imageId of ids) {
    const asset = entry.assets[imageId];
    if (!asset) throw Error("Референс библиотеки не найден");
    images.push({
      id: imageId,
      dataUrl: await encodeReference(
        await readFile(path.join(folder, asset.path)),
      ),
    });
  }
  return resourceFileSchema.parse({
    schemaVersion: 1,
    kind,
    definition,
    images,
  });
}
async function prepareReference(
  image: ResourceFile["images"][number],
  previous: Asset | undefined,
  folder: string,
) {
  const bytes = Buffer.from(
    image.dataUrl.slice(image.dataUrl.indexOf(",") + 1),
    "base64",
  );
  const { data, info } = await normalizeReference(bytes);
  if (previous) {
    const stored = await readFile(path.join(folder, previous.path)).catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return undefined;
        throw error;
      },
    );
    if (stored?.equals(data)) return { asset: previous, data, reused: true };
  }
  const id = randomUUID();
  return {
    asset: {
      id,
      path: `assets/${id}.png`,
      mime: "image/png",
      width: info.width,
      height: info.height,
    },
    data,
    reused: false,
  };
}

async function persistDefinition(
  file: ResourceFile,
  ids: string[],
  remapped: string[],
  assets: Record<string, Asset>,
  note: string,
) {
  if (file.kind === "style") {
    file.definition.exampleAssetIds = remapped;
    if (file.definition.referenceNotes) {
      const notes = file.definition.referenceNotes;
      file.definition.referenceNotes = Object.fromEntries(
        ids.flatMap((id, i) => (notes[id] ? [[remapped[i], notes[id]]] : [])),
      );
    }
    for (const asset of Object.values(assets)) stageStyleAsset(asset);
    await saveStyleDefinition(file.definition, note);
  } else {
    const replacements = new Map(ids.map((id, i) => [id, remapped[i]]));
    file.definition.referenceAssetIds = file.definition.referenceAssetIds.map(
      (id) => replacements.get(id)!,
    );
    for (const variant of file.definition.styleVariants ?? [])
      variant.referenceAssetIds = variant.referenceAssetIds.map((id) =>
        replacements.get(id)!,
      );
    await saveCharacterDefinition(file.definition, assets);
  }
}

export async function saveResource(
  raw: unknown,
  note = "",
): Promise<ResourceFile> {
  const file = resourceFileSchema.parse(raw);
  const ids = resourceAssetIds(file);
  const images = new Map(file.images.map((image) => [image.id, image]));
  if (ids.some((id) => !images.has(id)))
    throw Error(
      "В JSON отсутствует изображение для указанного референса. Добавь его или убери ID.",
    );
  const folder = file.kind === "style" ? styleAssetRoot() : characterRoot();
  const entries =
    file.kind === "style"
      ? await listStyleEntries(true)
      : await listCharacterEntries();
  const existing = entries.find(
    (entry) =>
      ("style" in entry ? entry.style.id : entry.character.id) ===
      file.definition.id,
  );
  // Decode every input before writing anything, so malformed imports leave no files behind.
  const prepared: Awaited<ReturnType<typeof prepareReference>>[] = [];
  const reusable =
    existing && "style" in existing
      ? Object.assign(
          {},
          ...styleHistory(existing).map((snapshot) => snapshot.assets),
          existing.assets,
        )
      : existing?.assets;
  for (const id of ids) {
    prepared.push(
      await prepareReference(images.get(id)!, reusable?.[id], folder),
    );
  }
  await mkdir(path.join(folder, "assets"), { recursive: true });
  const assets: Record<string, Asset> = {};
  const created: string[] = [];
  try {
    for (const { asset, data, reused } of prepared) {
      if (!reused) {
        const destination = path.join(folder, asset.path);
        await writeFile(destination, data, { flag: "wx" });
        created.push(destination);
      }
      assets[asset.id] = asset;
    }
    await persistDefinition(
      file,
      ids,
      prepared.map(({ asset }) => asset.id),
      assets,
      note,
    );
  } catch (error) {
    // A definition write can succeed before a later metadata write fails.
    // Never remove files that the catalog has already committed.
    const committed = await (
      file.kind === "style" ? listStyleEntries(true) : listCharacterEntries()
    )
      .then(
        (entries) =>
          new Set(
            entries.flatMap((entry) =>
              Object.values(entry.assets).map((asset) =>
                path.join(folder, asset.path),
              ),
            ),
          ),
      )
      .catch(() => null);
    if (committed) {
      await Promise.allSettled(
        created
          .filter((filename) => !committed.has(filename))
          .map((filename) => unlink(filename)),
      );
    }
    throw error;
  }
  return readResource(file.kind, file.definition.id);
}
