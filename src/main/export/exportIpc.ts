import { dialog, ipcMain, shell, type WebContents } from "electron";
import { z } from "zod";
import { activeVersion } from "../../shared/model";
import { repository, requireRoot } from "../projects/projectSession";
import { resolveAsset } from "../assets/assetIpc";
import { exportScrollVideo } from "./videoExport";
import { mkdtemp, writeFile, rm, realpath } from "node:fs/promises";
import { atomicWrite } from "../projects/atomicWrite";
import { tmpdir } from "node:os";
import path from "node:path";
import { idSchema } from "../../shared/scriptSchema";
import { renderPageImage } from "./pageImage";
import { visibleTextLayers } from "../../shared/pageLettering";
import type { Project } from "../../shared/model";
import { publicationVisuals } from "../../shared/publication";
import { exportPublicationImages } from "./publicationImages";

async function prepareVideoImages(
  p: Project,
  folder: string,
  signal: AbortSignal,
) {
  const files = [];
  for (const [index, page] of publicationVisuals(p, "video").entries()) {
    if (signal.aborted) throw Error("Экспорт отменён");
    const version = activeVersion(page)!;
    const asset = p.assets[version.assetId];
    const source = await resolveAsset(asset.previewPath ?? asset.path);
    if (!visibleTextLayers(version).length) {
      files.push(source);
      continue;
    }
    const destination = path.join(folder, `page-${index}.png`);
    await writeFile(destination, await renderPageImage(source, version));
    files.push(destination);
  }
  return files;
}
export function registerExportIpc() {
  ipcMain.handle("publication:export-images", async () => {
    const project = await repository.load(requireRoot());
    const result = await dialog.showOpenDialog({
      title: "Папка для PNG выпуска",
      properties: ["openDirectory", "createDirectory"],
    });
    if (result.canceled) return null;
    const folder = await exportPublicationImages(project, result.filePaths[0]);
    const error = await shell.openPath(folder);
    if (error)
      throw Error(
        `Изображения сохранены в ${folder}, но папку не удалось открыть: ${error}`,
      );
    return folder;
  });
  ipcMain.handle("page:export-image", async (_event, raw: unknown) => {
    const id = idSchema.parse(raw);
    const project = await repository.load(requireRoot());
    const page =
      project.cover?.id === id
        ? project.cover
        : project.pages.find((page) => page.id === id);
    const version = page && activeVersion(page);
    const asset = version && project.assets[version.assetId];
    if (!version || !asset)
      throw Error("Сначала импортируйте изображение страницы");
    const result = await dialog.showSaveDialog({
      title: "Экспорт страницы с текстом",
      defaultPath: `page-${id}.png`,
      filters: [{ name: "PNG", extensions: ["png"] }],
    });
    if (result.canceled || !result.filePath) return false;
    const output = result.filePath.toLowerCase().endsWith(".png")
      ? result.filePath
      : `${result.filePath}.png`;
    const source = await resolveAsset(asset.path);
    const existing = await realpath(output).catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return undefined;
        throw error;
      },
    );
    if (existing?.toLowerCase() === source.toLowerCase())
      throw Error("Сохраните экспорт отдельно от исходного изображения");
    await atomicWrite(output, await renderPageImage(source, version));
    return true;
  });
  let active: { owner: WebContents; abort: AbortController } | undefined;
  ipcMain.handle("video:cancel", (event) => {
    if (active?.owner === event.sender) active.abort.abort();
  });
  ipcMain.handle("video:export", async (event, raw: unknown) => {
    if (active) throw Error("Экспорт уже выполняется");
    const speed = z.number().min(20).max(1000).parse(raw);
    const p = await repository.load(requireRoot());
    const assets = publicationVisuals(p, "video").map((page) => {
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
    let preparedFolder: string | undefined;
    try {
      const r = await dialog.showSaveDialog({
        title: "Экспорт вертикального видео",
        defaultPath: "comic.mp4",
        filters: [{ name: "MP4", extensions: ["mp4"] }],
      });
      if (r.canceled || !r.filePath || job.abort.signal.aborted) return null;
      preparedFolder = await mkdtemp(path.join(tmpdir(), "comic-lettering-"));
      const files = await prepareVideoImages(
        p,
        preparedFolder,
        job.abort.signal,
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
      if (preparedFolder)
        await rm(preparedFolder, { recursive: true, force: true });
    }
  });
}
