import type {
  Project,
  Rect,
  Asset,
  Lettering,
  Variant,
} from "../../shared/model";
import { layoutPage } from "../pages/geometry";
import { coverFit } from "../frames/coverFit";
export type ScenePanel = {
  frameId: string;
  rect: Rect;
  asset?: Asset;
  imageRect?: Rect;
  crop?: Variant["crop"];
  lettering: Lettering[];
};
export type SceneDescription = {
  width: 1080;
  height: 1920;
  background: string;
  panels: ScenePanel[];
};
export function buildScene(
  p: Project,
  id: string,
  options: { includeText: boolean },
): SceneDescription {
  const page = p.pages.find((s) => s.id === id);
  if (!page) throw Error("Страница не найдена");
  const rects = layoutPage(page);
  return {
    width: 1080,
    height: 1920,
    background: page.background,
    panels: page.frameIds.map((frameId) => {
      const f = p.frames[frameId],
        v = f?.variants.find((a) => a.id === f.activeVariantId),
        asset = v ? p.assets[v.assetId] : undefined,
        rect = rects.get(frameId)!;
      return {
        frameId,
        rect,
        asset,
        crop: v?.crop,
        imageRect: asset && v ? coverFit(asset, rect, v.crop) : undefined,
        lettering: options.includeText ? (v?.lettering ?? []) : [],
      };
    }),
  };
}
