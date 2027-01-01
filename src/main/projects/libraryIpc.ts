import { ipcMain, shell } from "electron";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { ideasFile } from "../dataPaths";
import { ideaSchema } from "../../shared/scriptSchema";
import { knownRoots, rememberProject } from "./projectRegistry";
import { listProjectCards } from "./projectCards";
import { repository, requireRoot, setActiveRoot } from "./projectSession";
import { scanProjects } from "./scanProjects";
import { atomicWrite } from "./atomicWrite";
import { emptyTrash } from "./emptyTrash";
async function requireKnown(root: string) {
  if (typeof root !== "string" || !(await knownRoots()).roots.includes(root))
    throw Error("Сначала откройте папку проекта");
  return root;
}
export function registerLibraryIpc() {
  ipcMain.handle("library:empty-trash", emptyTrash);
  ipcMain.handle("library:list", listProjectCards);
  ipcMain.handle("library:open", async (_e, root: string) => {
    await requireKnown(root);
    const p = await repository.load(root);
    if (p.library.status === "trashed")
      throw Error("Сначала восстановите комикс из корзины");
    await rememberProject(root);
    setActiveRoot(root);
    return p;
  });
  ipcMain.handle("library:status", async (_e, root: string, raw: unknown) => {
    await requireKnown(root);
    const status = z
      .enum(["active", "completed", "archived", "trashed", "restore"])
      .parse(raw);
    const p = await repository.load(root),
      previous = p.library.status;
    p.library = {
      ...p.library,
      status:
        status === "restore" ? (p.library.previousStatus ?? "active") : status,
      updatedAt: new Date().toISOString(),
      previousStatus:
        previous === "trashed" ? p.library.previousStatus : previous,
    };
    p.revision++;
    await repository.save(root, p);
  });
  ipcMain.handle("library:reveal", async (_e, root?: string) => {
    const error = await shell.openPath(
      root ? await requireKnown(root) : requireRoot(),
    );
    if (error) throw Error(error);
  });
  const file = ideasFile();
  const readIdeas = async () => {
    try {
      return z
        .array(ideaSchema)
        .parse(JSON.parse(await readFile(file, "utf8")));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      return [];
    }
  };
  ipcMain.handle("ideas:list", async () => {
    const saved = await readIdeas();
    const result = await scanProjects(async (p) => p.idea);
    const ids = new Set(saved.map((i) => i.id));
    for (const idea of result.projects)
      if (!ids.has(idea.id)) {
        saved.push(idea);
        ids.add(idea.id);
      }
    return saved;
  });
  ipcMain.handle("ideas:save", async (_e, raw: unknown) => {
    const idea = ideaSchema.parse(raw),
      saved = (await readIdeas()).filter((i) => i.id !== idea.id);
    saved.push(idea);
    await mkdir(path.dirname(file), { recursive: true });
    await atomicWrite(file, JSON.stringify(saved, null, 2));
  });
}
