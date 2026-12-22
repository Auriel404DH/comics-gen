import { layoutLettering } from "../lettering/layoutLettering";
import { layoutPage } from "../pages/geometry";
import { uid, type Project, type Asset } from "../../shared/model";
export function addVariant(
  project: Project,
  frameId: string,
  asset: Asset,
): Project {
  const p = structuredClone(project),
    f = p.frames[frameId];
  if (!f) throw Error("Кадр не найден");
  p.assets[asset.id] = asset;
  const id = uid();
  f.variants.push({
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
