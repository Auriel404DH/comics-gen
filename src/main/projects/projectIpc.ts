import { dialog, ipcMain, clipboard } from "electron";
import { readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { repository, requireRoot, setActiveRoot } from "./projectSession";
import { comicsRoot, rememberProject } from "./projectRegistry";
import { createProject, type Project } from "../../shared/model";
import { projectFolderName, renameProjectFolder } from "./projectFolder";
export function registerProjectIpc() {
  ipcMain.handle("project:create", async () => {
    const p = createProject();
    const root = path.join(
      comicsRoot(),
      projectFolderName(p.story.title, p.id),
    );
    await mkdir(root, { recursive: true });
    if ((await readdir(root)).includes("manifest.json"))
      throw Error(
        "В папке уже есть проект. Откройте его или выберите другую папку.",
      );
    await repository.create(root, p);
    await rememberProject(root);
    setActiveRoot(root);
    return p;
  });
  ipcMain.handle("project:open", async () => {
    const r = await dialog.showOpenDialog({ properties: ["openDirectory"] });
    if (r.canceled) return null;
    const p = await repository.load(r.filePaths[0]);
    if (p.library?.status === "trashed")
      throw Error("Сначала восстановите комикс из корзины на главной");
    await rememberProject(r.filePaths[0]);
    setActiveRoot(r.filePaths[0]);
    return p;
  });
  ipcMain.handle("project:save", async (_e, p: Project) => {
    const root = requireRoot();
    const existing = await repository.load(root);
    if (p.id !== existing.id) throw Error("Неверный проект");
    await repository.save(root, p);
    setActiveRoot(await renameProjectFolder(root, p.story.title, p.id));
  });
  ipcMain.handle("script:read", async () => {
    const r = await dialog.showOpenDialog({
      filters: [{ name: "Сценарий", extensions: ["json"] }],
      properties: ["openFile"],
    });
    return r.canceled ? null : readFile(r.filePaths[0], "utf8");
  });
  ipcMain.handle("clipboard:write", (_e, text: string) => {
    if (typeof text !== "string") throw Error("Неверный текст");
    clipboard.writeText(text);
  });
  ipcMain.handle("text:save", async (_e, name: string, text: string) => {
    const r = await dialog.showSaveDialog({ defaultPath: path.basename(name) });
    if (r.canceled || !r.filePath) return false;
    await writeFile(r.filePath, text, "utf8");
    return true;
  });
}
