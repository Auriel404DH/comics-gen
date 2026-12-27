import {
  mkdir,
  readFile,
  readdir,
  copyFile,
  realpath,
  rename,
} from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { Checkpoint } from "../../shared/bridge";
import type { Project } from "../../shared/model";
import { ProjectRepository } from "./projectRepository";
import { atomicWrite } from "./atomicWrite";

// Snapshot only validated project files; never include checkpoints recursively.
export async function copyAssets(
  source: string,
  destination: string,
  project: Project,
) {
  const base = await realpath(source);
  for (const asset of Object.values(project.assets)) {
    for (const relative of new Set(
      [
        asset.path,
        asset.previewPath,
        asset.thumbnailPath,
        asset.editorPath,
      ].filter((s): s is string => !!s),
    )) {
      const file = await realpath(path.join(source, relative));
      const local = path.relative(base, file);
      if (local.startsWith("..") || path.isAbsolute(local))
        throw Error("Изображение находится вне папки проекта");
      const target = path.join(destination, relative);
      await mkdir(path.dirname(target), { recursive: true });
      await copyFile(file, target);
    }
  }
}
export class CheckpointRepository {
  constructor(private projects: ProjectRepository) {}
  async list(root: string): Promise<Checkpoint[]> {
    const folder = path.join(root, "checkpoints");
    let entries;
    try {
      entries = await readdir(folder, { withFileTypes: true });
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw e;
    }
    const result: Checkpoint[] = [];
    for (const entry of entries.filter(
      (e) => e.isDirectory() && !e.name.startsWith("."),
    )) {
      const data = JSON.parse(
        await readFile(
          path.join(folder, entry.name, "checkpoint.json"),
          "utf8",
        ),
      );
      result.push({
        id: entry.name,
        name: String(data.name),
        createdAt: String(data.createdAt),
      });
    }
    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async create(root: string, name: string) {
    if (typeof name !== "string" || !name.trim())
      throw Error("Введите имя контрольной точки");
    const project = await this.projects.load(root);
    const id = randomUUID(),
      folder = path.join(root, "checkpoints");
    const temp = path.join(folder, `.${id}`),
      target = path.join(folder, id);
    await mkdir(temp, { recursive: true });
    await copyAssets(root, temp, project);
    await atomicWrite(
      path.join(temp, "manifest.json"),
      JSON.stringify(project, null, 2),
    );
    await atomicWrite(
      path.join(temp, "checkpoint.json"),
      JSON.stringify({
        name: name.trim(),
        createdAt: new Date().toISOString(),
      }),
    );
    await rename(temp, target);
  }
  async restore(root: string, id: string) {
    if (!/^[a-f0-9-]{36}$/.test(id)) throw Error("Неверная контрольная точка");
    const source = path.join(root, "checkpoints", id);
    const snapshot = await new ProjectRepository().load(source);
    const current = await this.projects.load(root);
    if (snapshot.id !== current.id)
      throw Error("Контрольная точка другого проекта");
    await this.create(root, "Перед восстановлением");
    await copyAssets(source, root, snapshot);
    snapshot.revision = current.revision + 1;
    snapshot.library = {
      ...snapshot.library,
      status: snapshot.library?.status ?? "active",
      updatedAt: new Date().toISOString(),
    };
    await this.projects.save(root, snapshot);
    return snapshot;
  }
}
