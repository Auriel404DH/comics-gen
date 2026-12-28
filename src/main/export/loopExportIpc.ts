import { ipcMain, dialog, type WebContents } from "electron";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { createLoopExportJob } from "./loopExportJob";
import {
  planLoopExport,
  type LoopExportOptions,
} from "../../shared/loopExport";

export function registerLoopExportIpc() {
  let busy = false;
  let active:
    | {
        id: string;
        owner: WebContents;
        job: ReturnType<typeof createLoopExportJob>;
        dispose: () => void;
      }
    | undefined;
  function owned(owner: WebContents, id: string) {
    if (!active || active.owner !== owner || active.id !== id)
      throw Error("Сеанс экспорта не найден");
    return active;
  }
  ipcMain.handle(
    "loop-export:begin",
    async (event, options: LoopExportOptions) => {
      planLoopExport(options);
      if (busy) throw Error("Предыдущий экспорт ещё завершается");
      busy = true;
      try {
        const selection = process.env.COMIC_TEST_EXPORT_ROOT
          ? {
              canceled: false,
              filePath: path.join(
                process.env.COMIC_TEST_EXPORT_ROOT,
                "loop.webp",
              ),
            }
          : await dialog.showSaveDialog({
              title: "Экспорт цикла WebP",
              defaultPath: "loop.webp",
              filters: [{ name: "Animated WebP", extensions: ["webp"] }],
            });
        if (
          selection.canceled ||
          !selection.filePath ||
          event.sender.isDestroyed()
        ) {
          busy = false;
          return null;
        }
        const target = selection.filePath.toLowerCase().endsWith(".webp")
          ? selection.filePath
          : selection.filePath + ".webp";
        const id = randomUUID(),
          job = createLoopExportJob(options, target);
        const dispose = () => {
          event.sender.removeListener("destroyed", abort);
          active = undefined;
          busy = false;
        };
        const abort = () => {
          job.cancel();
          if (!job.encoding) dispose();
        };
        event.sender.once("destroyed", abort);
        active = { id, owner: event.sender, job, dispose };
        return id;
      } catch (error) {
        busy = false;
        throw error;
      }
    },
  );
  ipcMain.handle(
    "loop-export:frame",
    (event, id: string, index: number, bytes: Uint8Array) =>
      owned(event.sender, id).job.append(index, bytes),
  );
  ipcMain.handle("loop-export:finish", async (event, id: string) => {
    const current = owned(event.sender, id);
    if (current.job.encoding) throw Error("Кодирование уже запущено");
    try {
      return await current.job.finish();
    } finally {
      current.dispose();
    }
  });
  ipcMain.handle("loop-export:cancel", (event, id: string) => {
    if (!active || active.owner !== event.sender || active.id !== id) return;
    active.job.cancel();
    if (!active.job.encoding) active.dispose();
  });
}
