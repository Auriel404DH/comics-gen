import { dialog, ipcMain, type WebContents } from "electron";
import { z } from "zod";
import { activeVersion } from "../../shared/model";
import { includedPages } from "../../features/pages/pageWorkflow";
import { repository, requireRoot } from "../projects/projectSession";
import { resolveAsset } from "../assets/assetIpc";
import { exportScrollVideo } from "./videoExport";
export function registerExportIpc() {
  let active: { owner: WebContents; abort: AbortController } | undefined;
  ipcMain.handle("video:cancel", (event) => {
    if (active?.owner === event.sender) active.abort.abort();
  });
  ipcMain.handle("video:export", async (event, raw: unknown) => {
    if (active) throw Error("Экспорт уже выполняется");
    const speed = z.number().min(20).max(1000).parse(raw);
    const p = await repository.load(requireRoot());
    const assets = includedPages(p).map((page) => {
      const v = activeVersion(page);
      if (!v?.approved)
        throw Error("Утвердите активные версии всех страниц перед экспортом");
      return p.assets[v.assetId];
    });
    if (!assets.length || assets.some((a) => !a))
      throw Error("Нет готовых страниц");
    const job = { owner: event.sender, abort: new AbortController() };
    active = job;
    const abort = () => job.abort.abort();
    event.sender.once("destroyed", abort);
    try {
      const r = await dialog.showSaveDialog({
        title: "Экспорт вертикального видео",
        defaultPath: "comic.mp4",
        filters: [{ name: "MP4", extensions: ["mp4"] }],
      });
      if (r.canceled || !r.filePath || job.abort.signal.aborted) return null;
      const files = await Promise.all(
        assets.map((a) => resolveAsset(a.previewPath ?? a.path)),
      );
      return await exportScrollVideo(
        files,
        r.filePath.toLowerCase().endsWith(".mp4")
          ? r.filePath
          : `${r.filePath}.mp4`,
        speed,
        job.abort.signal,
      );
    } finally {
      event.sender.removeListener("destroyed", abort);
      active = undefined;
    }
  });
}
