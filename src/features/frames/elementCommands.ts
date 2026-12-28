import { uid, type Asset, type Project } from "../../shared/model";
import {
  elementSchema,
  type PanelElement,
} from "../../shared/panelEngineSchema";
import { panelAppearance } from "../pages/panelLayout";
export function addPanelElement(
  project: Project,
  frameId: string,
  asset: Asset,
): Project {
  const p = structuredClone(project),
    f = p.frames[frameId],
    v = f?.variants.find((v) => v.id === f.activeVariantId);
  if (!v) throw Error("Сначала выберите основной вариант изображения");
  if (!["image/png", "image/webp"].includes(asset.mime))
    throw Error(
      "Для дополнительного элемента выберите PNG или WebP с подготовленной прозрачностью",
    );
  if ((v.elements?.length ?? 0) >= 32)
    throw Error("На вариант допускается до 32 дополнительных элементов");
  p.assets[asset.id] = asset;
  const page = p.pages.find((s) => s.frameIds.includes(frameId))!;
  const panel = panelAppearance(page, frameId);
  const height = Math.min(
    0.8,
    (((0.4 * panel.width) / panel.height) * asset.height) / asset.width,
  );
  const width =
    (((height * panel.height) / panel.width) * asset.width) / asset.height;
  v.elements = [
    ...(v.elements ?? []),
    {
      id: uid(),
      assetId: asset.id,
      rect: { x: 0.1, y: 0.1, width, height },
      opacity: 1,
      clipToPanel: false,
    },
  ];
  return p;
}
export function patchPanelElement(
  project: Project,
  frameId: string,
  id: string,
  patch: Partial<PanelElement> | null,
): Project {
  const p = structuredClone(project),
    f = p.frames[frameId],
    v = f?.variants.find((v) => v.id === f.activeVariantId);
  if (!v?.elements?.some((e) => e.id === id)) throw Error("Элемент не найден");
  v.elements = patch
    ? v.elements.map((e) =>
        e.id === id ? elementSchema.parse({ ...e, ...patch, id: e.id }) : e,
      )
    : v.elements.filter((e) => e.id !== id);
  return p;
}
