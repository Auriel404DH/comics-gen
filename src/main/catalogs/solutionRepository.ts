import { libraryRoot } from "../dataPaths";
import { copyFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { solutionSchema } from "../../shared/resourceSchema";
import { assetSchema } from "../../shared/projectSchema";
import type { Asset } from "../../shared/model";
import { repository, requireRoot } from "../projects/projectSession";
import { readCatalog, writeCatalog, removeCatalog } from "./catalogFiles";

const entrySchema = z.object({
  solution: solutionSchema,
  assets: z.record(z.string(), assetSchema),
  history: z
    .array(
      z.object({
        solution: solutionSchema,
        assets: z.record(z.string(), assetSchema),
        createdAt: z.string(),
        note: z.string(),
      }),
    )
    .optional(),
});
export function solutionHistory(entry: z.infer<typeof entrySchema>) {
  return (
    entry.history ?? [
      {
        solution: {
          ...entry.solution,
          version: entry.solution.version ?? { id: "legacy", number: 1 },
        },
        assets: entry.assets,
        createdAt: "",
        note: "Исходная сохранённая карточка",
      },
    ]
  );
}
export const solutionRoot = () => path.join(libraryRoot(), "visual-solutions");
export const listSolutionEntries = () =>
  readCatalog(
    path.join(solutionRoot(), "entries"),
    entrySchema,
    (entry) => entry.solution.id,
  );
export async function getSolutionEntry(
  id: string,
  versionId?: string,
): Promise<z.infer<typeof entrySchema>> {
  const entry = (await listSolutionEntries()).find(
    (entry) => entry.solution.id === id,
  );
  if (!entry) throw Error("Визуальное решение не найдено");
  if (versionId) {
    const snapshot = solutionHistory(entry).find(
      (item) => item.solution.version?.id === versionId,
    );
    if (!snapshot) throw Error("Версия карточки не найдена");
    return snapshot;
  }
  return entry;
}
let writes: Promise<void> = Promise.resolve();
export function saveSolutionDefinition(
  raw: unknown,
  assets: Record<string, Asset>,
  note = "",
) {
  const solution = solutionSchema.parse(raw);
  const work = writes
    .catch(() => {})
    .then(async () => {
      for (const id of solution.referenceAssetIds)
        if (!assets[id]) throw Error("Референс визуального решения не найден");
      const previous = (await listSolutionEntries()).find(
        (entry) => entry.solution.id === solution.id,
      );
      if (
        previous?.solution.version &&
        solution.version?.id !== previous.solution.version.id
      )
        throw Error(
          "Карточка уже обновлена. Открой актуальную версию перед сохранением.",
        );
      const history = previous ? solutionHistory(previous) : [];
      solution.version = {
        id: randomUUID(),
        number:
          Math.max(
            0,
            ...history.map((item) => item.solution.version?.number ?? 1),
          ) + 1,
      };
      await writeCatalog(path.join(solutionRoot(), "entries"), solution.id, {
        solution,
        assets,
        history: [
          ...history,
          {
            solution,
            assets,
            createdAt: new Date().toISOString(),
            note: note.trim() || "Сохранение карточки",
          },
        ],
      });
    });
  writes = work;
  return work;
}
export const removeSolutionDefinition = (id: string) =>
  removeCatalog(path.join(solutionRoot(), "entries"), id);
export async function selectLibrarySolution(id: string, pageId: string) {
  const entry = await getSolutionEntry(id);
  const root = requireRoot();
  const project = await repository.load(root);
  const page = project.pages.find((page) => page.id === pageId);
  if (!page) throw Error("Страница не найдена");
  const snapshot = structuredClone(entry.solution);
  const refs = [];
  for (const id of snapshot.referenceAssetIds) {
    const source = entry.assets[id];
    if (!source) throw Error("Референс визуального решения не найден");
    const asset = { ...source, id: randomUUID() };
    asset.path = `assets/${asset.id}${path.extname(source.path)}`;
    await copyFile(
      path.join(solutionRoot(), source.path),
      path.join(root, asset.path),
    );
    project.assets[asset.id] = asset;
    refs.push(asset.id);
  }
  snapshot.referenceAssetIds = refs;
  page.visualSolutions = [
    ...(page.visualSolutions ?? []).filter((item) => item.id !== id),
    snapshot,
  ];
  if (page.solutionPreferences)
    page.solutionPreferences.excludedIds =
      page.solutionPreferences.excludedIds.filter((item) => item !== id);
  project.revision++;
  await repository.save(root, project);
  return project;
}
