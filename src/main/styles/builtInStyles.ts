import { readFile, mkdir, copyFile } from "node:fs/promises";
import { constants } from "node:fs";
import sharp from "sharp";
import path from "node:path";
import { z } from "zod";
import { defaultStyle, type Style, type Asset } from "../../shared/model";
import { styleSchema } from "../../shared/scriptSchema";

export async function loadBuiltInStyles(directory: string): Promise<Style[]> {
  const ids = z
    .array(z.string().regex(/^[a-z0-9-]+$/))
    .min(1)
    .parse(
      JSON.parse(await readFile(path.join(directory, "index.json"), "utf8")),
    );
  if (new Set(ids).size !== ids.length)
    throw Error("Повторяющийся профиль стиля");
  return Promise.all(
    ids.map(async (id) => {
      const folder = path.join(directory, id);
      const raw = JSON.parse(
        await readFile(path.join(folder, "style.json"), "utf8"),
      );
      const specification = await readFile(
        path.join(folder, "specification.md"),
        "utf8",
      );
      const style = styleSchema.parse({
        ...defaultStyle(),
        ...raw,
        profile: { ...raw.profile, specification },
      });
      z.array(z.string().regex(/^[A-Za-z0-9_-]+$/)).parse(
        style.exampleAssetIds,
      );
      if (
        style.id !== id ||
        style.profile?.id !== id ||
        new Set(style.exampleAssetIds).size !== style.exampleAssetIds.length ||
        style.exampleAssetIds.length !==
          style.profile.referenceRequirements.length
      )
        throw Error(`Некорректный встроенный профиль: ${id}`);
      return style;
    }),
  );
}

export async function installBuiltInReferences(
  directory: string,
  cache: string,
  style: Style,
): Promise<Record<string, Asset>> {
  const assets: Record<string, Asset> = {};
  await mkdir(path.join(cache, "assets"), { recursive: true });
  for (const [index, id] of style.exampleAssetIds.entries()) {
    const reference = style.profile!.referenceRequirements[index];
    const source = path.join(
      directory,
      style.id,
      "references",
      reference.filename,
    );
    const metadata = await sharp(source, {
      limitInputPixels: 40_000_000,
    }).metadata();
    if (metadata.format !== "png" || !metadata.width || !metadata.height)
      throw Error(`Некорректный референс профиля: ${style.id}`);
    const relative = `assets/${id}.png`;
    try {
      await copyFile(
        source,
        path.join(cache, relative),
        constants.COPYFILE_EXCL,
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    assets[id] = {
      id,
      path: relative,
      mime: "image/png",
      width: metadata.width,
      height: metadata.height,
    };
  }
  return assets;
}
