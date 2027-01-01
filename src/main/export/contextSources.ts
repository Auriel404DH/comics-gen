import type { Asset } from "../../shared/model";
import {
  listSolutionEntries,
  solutionRoot,
} from "../catalogs/solutionRepository";
import type { ContextSources } from "../../shared/buildProjectContext";

export type ContextImageSource = { root: string; asset: Asset };
export type LoadedContextSources = ContextSources & {
  images: Map<string, ContextImageSource>;
};
export async function loadContextSources(): Promise<LoadedContextSources> {
  const entries = (await listSolutionEntries()).filter(
    (entry) => entry.solution.status !== "archived",
  );
  const images = new Map<string, ContextImageSource>();
  for (const entry of entries)
    for (const id of entry.solution.referenceAssetIds) {
      const asset = entry.assets[id];
      if (!asset)
        throw Error(`Нет референса ${id} приёма ${entry.solution.name}`);
      images.set(`solution:${entry.solution.id}:${id}`, {
        root: solutionRoot(),
        asset,
      });
    }
  return { solutions: entries.map((entry) => entry.solution), images };
}
