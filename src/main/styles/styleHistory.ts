import { randomUUID } from "node:crypto";
import { z } from "zod";
import { styleSchema } from "../../shared/scriptSchema";
import { assetSchema } from "../../shared/projectSchema";
import type { Style, Asset } from "../../shared/model";

const snapshotSchema = z.object({
  style: styleSchema,
  assets: z.record(z.string(), assetSchema),
  createdAt: z.string(),
  note: z.string(),
});
export const styleEntrySchema = z.object({
  style: styleSchema,
  assets: z.record(z.string(), assetSchema),
  history: z.array(snapshotSchema).optional(),
});
export type StyleEntry = z.infer<typeof styleEntrySchema> & {
  builtIn?: boolean;
};

export function styleHistory(entry: StyleEntry) {
  return (
    entry.history ?? [
      {
        style: {
          ...entry.style,
          version: entry.style.version ?? { id: "legacy", number: 1 },
        },
        assets: entry.assets,
        createdAt: "",
        note: "Исходная версия",
      },
    ]
  );
}
export function nextStyleEntry(
  style: Style,
  assets: Record<string, Asset>,
  previous: StyleEntry | undefined,
  note: string,
): StyleEntry {
  if (
    previous?.style.version &&
    style.version &&
    previous.style.version.id !== style.version.id
  )
    throw Error(
      "Стиль уже обновлён. Открой актуальную версию перед сохранением.",
    );
  const history = previous ? styleHistory(previous) : [];
  const number =
    Math.max(0, ...history.map((item) => item.style.version?.number ?? 1)) + 1;
  const snapshot = {
    style: { ...style, version: { id: randomUUID(), number } },
    assets,
    createdAt: new Date().toISOString(),
    note: note.trim() || (previous ? "Обновление стиля" : "Создание стиля"),
  };
  return { style: snapshot.style, assets, history: [...history, snapshot] };
}
