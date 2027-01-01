import { dialog, ipcMain, shell } from "electron";
import { z } from "zod";
import { repository, requireRoot } from "../projects/projectSession";
import { exportProjectContext } from "./contextExport";

export function registerContextExportIpc() {
  let exporting = false;
  ipcMain.handle("context:export", async (_event, raw: unknown) => {
    const mode = z.enum(["full", "update"]).parse(raw);
    if (exporting) throw Error("Экспорт контекста уже выполняется");
    exporting = true;
    try {
      const root = requireRoot();
      const result = await dialog.showOpenDialog({
        title: "Папка для контекста",
        properties: ["openDirectory", "createDirectory"],
      });
      if (result.canceled) return { status: "cancelled" as const };
      if (requireRoot() !== root)
        throw Error("Открытый проект изменился; повторите экспорт");
      const project = await repository.load(root);
      const exported = await exportProjectContext(
        project,
        root,
        result.filePaths[0],
        mode,
      );
      if (!exported) return { status: "unchanged" as const };
      const openError = await shell.openPath(exported.folder);
      return {
        status: "exported" as const,
        ...exported,
        openError: openError || undefined,
      };
    } finally {
      exporting = false;
    }
  });
}
