import { LayoutPresetRepository } from "./layoutPresetRepository";
import { app, ipcMain, shell } from "electron";
import path from "node:path";
import type { ProjectCard } from "../../shared/bridge";
import { knownRoots, rememberProject } from "./projectRegistry";
import { listProjectCards } from "./projectCards";
import { repository, requireRoot, setActiveRoot } from "./projectSession";
import { CheckpointRepository } from "./checkpointRepository";

async function requireKnown(root: string) {
  if (typeof root !== "string" || !(await knownRoots()).roots.includes(root))
    throw Error("Сначала откройте папку проекта");
  return root;
}
export function registerLibraryIpc() {
  const presets = new LayoutPresetRepository(
    path.join(app.getPath("userData"), "layout-library"),
  );
  ipcMain.handle("layouts:list", () => presets.list());
  ipcMain.handle("layouts:save", (_e, preset) => presets.save(preset));
  const checkpoints = new CheckpointRepository(repository);
  ipcMain.handle("library:list", listProjectCards);
  ipcMain.handle("library:open", async (_e, root: string) => {
    await requireKnown(root);
    const p = await repository.load(root);
    if (p.library?.status === "trashed")
      throw Error("Сначала восстановите комикс из корзины");
    await rememberProject(root);
    setActiveRoot(root);
    return p;
  });
  ipcMain.handle("library:status", async (_e, root: string, status: string) => {
    await requireKnown(root);
    if (
      !["active", "completed", "archived", "trashed", "restore"].includes(
        status,
      )
    )
      throw Error("Неверный статус");
    const p = await repository.load(root),
      previous = p.library?.status ?? "active";
    p.library = {
      ...p.library,
      status:
        status === "restore"
          ? (p.library?.previousStatus ?? "active")
          : (status as ProjectCard["status"]),
      updatedAt: new Date().toISOString(),
      previousStatus:
        previous === "trashed" ? p.library?.previousStatus : previous,
    };
    p.revision++;
    await repository.save(root, p);
  });
  ipcMain.handle("library:reveal", async () => {
    const error = await shell.openPath(requireRoot());
    if (error) throw Error(error);
  });
  ipcMain.handle("checkpoint:list", () => checkpoints.list(requireRoot()));
  ipcMain.handle("checkpoint:create", (_e, name: string) =>
    checkpoints.create(requireRoot(), name),
  );
  ipcMain.handle("checkpoint:restore", (_e, id: string) =>
    checkpoints.restore(requireRoot(), id),
  );
}
