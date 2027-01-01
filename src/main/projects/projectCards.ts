import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import type { Project } from "../../shared/model";
import type { ProjectCard } from "../../shared/bridge";
import { scanProjects } from "./scanProjects";
import { activeVersion } from "../../shared/model";

function coverAsset(project: Project) {
  const id =
    project.library?.coverAssetId ??
    (project.cover && activeVersion(project.cover)?.assetId) ??
    project.pages
      .filter((page) => !page.excluded)
      .map((page) => {
        return page.versions.find(
          (variant) => variant.id === page.activeVersionId,
        )?.assetId;
      })
      .find(Boolean);
  return id ? project.assets[id] : undefined;
}

async function readCover(root: string, project: Project) {
  const asset = coverAsset(project);
  if (!asset) return;
  try {
    const base = await realpath(root);
    const file = await realpath(
      path.join(root, asset.thumbnailPath ?? asset.path),
    );
    const relative = path.relative(base, file);
    if (relative.startsWith("..") || path.isAbsolute(relative))
      throw Error("Недопустимая обложка");
    return `data:${asset.thumbnailPath ? "image/png" : asset.mime};base64,${(await readFile(file)).toString("base64")}`;
  } catch {
    /* Missing cover must not hide a project. */
  }
}

async function projectCard(
  p: Project,
  root: string,
  openedAt: string,
): Promise<ProjectCard> {
  const cover = await readCover(root, p);
  return {
    root,
    id: p.id,
    title: p.story.title,
    status: p.library?.status ?? "active",
    updatedAt:
      p.library?.updatedAt ??
      (await stat(path.join(root, "manifest.json"))).mtime.toISOString(),
    openedAt,
    cover,
  };
}

export async function listProjectCards() {
  const result = await scanProjects(projectCard);
  result.projects.sort(
    (a, b) =>
      b.openedAt.localeCompare(a.openedAt) ||
      b.updatedAt.localeCompare(a.updatedAt),
  );
  return result;
}
