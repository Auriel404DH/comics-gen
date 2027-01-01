import { dialog } from "electron";
import { lstat, realpath, rm } from "node:fs/promises";
import path from "node:path";
import { comicsRoot, forgetProjects } from "./projectRegistry";
import { scanProjects } from "./scanProjects";
import { repository, activeRoot, setActiveRoot } from "./projectSession";
import { isProjectFolderName } from "./projectFolder";

async function managedFolder(root: string, id: string) {
  const base = await realpath(comicsRoot()),
    target = await realpath(root);
  const same = (a: string, b: string) =>
    process.platform === "win32"
      ? a.toLowerCase() === b.toLowerCase()
      : a === b;
  if (
    (await lstat(root)).isSymbolicLink() ||
    !same(path.dirname(target), base) ||
    !isProjectFolderName(path.basename(target), id)
  )
    throw Error(
      "Папка находится вне управляемого хранилища. Её можно удалить вручную.",
    );
  return target;
}
export async function emptyTrash() {
  const scanned = await scanProjects(async (project, root) =>
    project.library.status === "trashed"
      ? { root, id: project.id, title: project.story.title }
      : undefined,
  );
  const errors = [...scanned.errors],
    candidates = [];
  for (const project of scanned.projects) {
    try {
      await managedFolder(project.root, project.id);
      candidates.push(project);
    } catch (error) {
      errors.push(`${project.title}: ${String(error)}`);
    }
  }
  if (!candidates.length) return { deleted: 0, errors };
  const result = await dialog.showMessageBox({
    type: "warning",
    message: `Очистить корзину: ${candidates.length} комиксов?`,
    detail: `Папки проектов и все изображения будут удалены без возможности восстановления.\n\n${candidates.map((item) => item.title).join("\n")}`,
    buttons: ["Отмена", "Удалить навсегда"],
    defaultId: 0,
    cancelId: 0,
  });
  if (result.response !== 1) return { deleted: 0, errors };
  const deleted: string[] = [];
  for (const candidate of candidates) {
    try {
      const current = await repository.load(candidate.root);
      if (current.id !== candidate.id || current.library.status !== "trashed")
        throw Error("Состояние комикса изменилось; удаление отменено.");
      const target = await managedFolder(candidate.root, candidate.id);
      await rm(target, { recursive: true });
      deleted.push(candidate.root);
      if (activeRoot === candidate.root) setActiveRoot("");
    } catch (error) {
      errors.push(`${candidate.title}: ${String(error)}`);
    }
  }
  if (deleted.length) await forgetProjects(deleted);
  return { deleted: deleted.length, errors };
}
