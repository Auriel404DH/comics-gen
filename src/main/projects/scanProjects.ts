import { stat } from "node:fs/promises";
import path from "node:path";
import type { Project } from "../../shared/model";
import { knownRoots } from "./projectRegistry";
import { repository } from "./projectSession";

async function hasManifest(root: string, registered: boolean) {
  try {
    await stat(path.join(root, "manifest.json"));
  } catch (e) {
    // Ignore asset-only folders, but report broken registered projects.
    if (!registered && (e as NodeJS.ErrnoException).code === "ENOENT")
      return false;
  }
  return true;
}

export async function scanProjects<T>(
  visit: (
    project: Project,
    root: string,
    openedAt: string,
  ) => Promise<T | undefined>,
) {
  const { records, roots } = await knownRoots();
  const projects: T[] = [],
    errors: string[] = [];
  for (const root of roots) {
    try {
      if (!(await hasManifest(root, !!records[root]))) continue;
      const result = await visit(
        await repository.load(root),
        root,
        records[root]?.openedAt ?? "",
      );
      if (result !== undefined) projects.push(result);
    } catch (e) {
      errors.push(`${root}: ${String(e)}`);
    }
  }
  return { projects, errors };
}
