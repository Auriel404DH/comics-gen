import { rememberProject } from "./projectRegistry";
import { dialog, ipcMain } from "electron";
import path from "node:path";
import { readProjectArchive, writeProjectArchive } from "./projectArchive";
import { requireRoot, setActiveRoot } from "./projectSession";
import { activeRoot, repository } from "./projectSession";
import { independentArchiveCopy } from "../../features/projects/archiveCopy";
import { readFile } from "node:fs/promises";
import { decodeImage } from "../assets/imageInfo";
export function registerArchiveIpc() {
  ipcMain.handle("archive:save", async () => {
    const r = await dialog.showSaveDialog({
      defaultPath: "comic.comicproj",
      filters: [{ name: "Проект комикса", extensions: ["comicproj"] }],
    });
    if (!r.canceled && r.filePath)
      await writeProjectArchive(requireRoot(), r.filePath);
  });
  ipcMain.handle("archive:open", async () => {
    const file = await dialog.showOpenDialog({
      filters: [{ name: "Проект комикса", extensions: ["comicproj"] }],
      properties: ["openFile"],
    });
    if (file.canceled) return null;
    const dir = await dialog.showOpenDialog({
      title: "Родительская папка для рабочей копии",
      properties: ["openDirectory", "createDirectory"],
    });
    if (dir.canceled) return null;
    const root = path.join(dir.filePaths[0], `comic-${Date.now()}`);
    let p = await readProjectArchive(file.filePaths[0], root, async (file) => {
      await decodeImage(await readFile(file));
    });
    const current = activeRoot ? await repository.load(activeRoot) : null;
    const same = current?.id === p.id;
    const choice = await dialog.showMessageBox({
      type: "question",
      message: same ? "Этот комикс уже открыт" : "Как открыть архив?",
      buttons: [
        same ? "Открыть текущий проект" : "Продолжить этот комикс",
        "Создать независимую копию",
        "Отмена",
      ],
      defaultId: 0,
      cancelId: 2,
    });
    if (choice.response === 2) return null;
    if (choice.response === 0 && same) return current;
    if (choice.response === 1) {
      p = independentArchiveCopy(p);
      await repository.save(root, p);
    }
    await rememberProject(root);
    setActiveRoot(root);
    return p;
  });
}
