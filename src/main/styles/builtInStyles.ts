import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { defaultStyle, type Style } from "../../shared/model";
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
      if (
        style.id !== id ||
        style.profile?.id !== id ||
        style.exampleAssetIds.length
      )
        throw Error(`Некорректный встроенный профиль: ${id}`);
      return style;
    }),
  );
}
