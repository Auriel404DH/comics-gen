import { layoutLettering } from "../lettering/layoutLettering";
import { layoutPage } from "../pages/geometry";
import { uid, type Project, type Asset } from "../../shared/model";
import { promptRecordForImport } from "../prompts/promptHistory";
import { currentCropBasis } from "./cropCommands";
export function addVariant(
  project: Project,
  frameId: string,
  asset: Asset,
): Project {
  if (!project.frames[frameId]) throw Error("Кадр не найден");
  const stale = project.frames[frameId].prompt.sourceRevision < 0;
  const captured = promptRecordForImport(structuredClone(project), frameId);
  const p = captured.project,
    f = p.frames[frameId];
  p.assets[asset.id] = asset;
  const id = uid();
  f.variants.push({
    cropBasis: currentCropBasis(p, frameId),
    review: "imported",
    generation: {
      importedAt: new Date().toISOString(),
      frameId,
      ...(captured.record ? { prompt: structuredClone(captured.record) } : {}),
      staleAtImport:
        stale || (!!captured.record && captured.record.text !== f.prompt.text),
    },
    id,
    assetId: asset.id,
    crop: { scale: 1, offsetX: 0, offsetY: 0 },
    lettering: layoutLettering(
      f.texts,
      p.style,
      p.pages.find((page) => page.frameIds.includes(frameId))
        ? layoutPage(
            p.pages.find((page) => page.frameIds.includes(frameId))!,
          ).get(frameId)!
        : { x: 0, y: 0, width: 500, height: 800 },
    ),
  });
  f.activeVariantId = id;
  if (f.prompt.text) f.prompt.sourceRevision = -1;
  return p;
}
export function setActiveVariant(
  project: Project,
  id: string,
  variantId: string,
): Project {
  const p = structuredClone(project);
  if (!p.frames[id].variants.some((v) => v.id === variantId))
    throw Error("Вариант не найден");
  p.frames[id].activeVariantId = variantId;
  if (p.frames[id].prompt.text && p.frames[id].prompt.config?.mode === "refine")
    p.frames[id].prompt.sourceRevision = -1;
  return p;
}
