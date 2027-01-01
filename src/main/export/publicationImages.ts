import { mkdtemp, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { activeVersion, type Project } from "../../shared/model";
import { publicationVisuals } from "../../shared/publication";
import { resolveAsset } from "../assets/assetIpc";
import { renderPageImage } from "./pageImage";

export async function exportPublicationImages(
  project: Project,
  destination: string,
) {
  const pages = publicationVisuals(project, "images");
  if (!pages.length) throw Error("Нет страниц для экспорта");
  const folder = await mkdtemp(path.join(destination, "comic-images-"));
  try {
    const records = [];
    let number = 1;
    for (const page of pages) {
      const version = activeVersion(page);
      const asset = version && project.assets[version.assetId];
      if (!version || !asset)
        throw Error(
          page.id === project.cover?.id
            ? "У обложки нет выбранного изображения"
            : "У страницы нет выбранного изображения",
        );
      const isCover = page.id === project.cover?.id;
      const name = isCover
        ? "000-cover.png"
        : `${String(number++).padStart(3, "0")}-page.png`;
      await writeFile(
        path.join(folder, name),
        await renderPageImage(await resolveAsset(asset.path), version),
      );
      records.push({
        file: name,
        cover: isCover,
        pageId: page.id,
        versionId: version.id,
      });
    }
    await writeFile(
      path.join(folder, "images.json"),
      JSON.stringify(records, null, 2),
    );
    return folder;
  } catch (error) {
    await rm(folder, { recursive: true, force: true });
    throw error;
  }
}
