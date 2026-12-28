import type {
  PanelLayout,
  Project,
  Rect,
  Asset,
  Lettering,
  Variant,
} from "../../shared/model";
import { panelAppearance, panelOrder } from "../pages/panelLayout";
import { layoutPage } from "../pages/geometry";
import { coverFit } from "../frames/coverFit";
import type { PanelElement } from "../../shared/panelEngineSchema";
import { panelSafety } from "../pages/panelSafety";
import type { FrameLoop } from "../../shared/loopSchema";
export type ScenePanel = {
  loop?: FrameLoop;
  variantId?: string;
  elements?: Array<PanelElement & { asset: Asset }>;
  frameId: string;
  rect: Rect;
  appearance?: PanelLayout;
  asset?: Asset;
  imageRect?: Rect;
  crop?: Variant["crop"];
  lettering: Lettering[];
};
export type SceneDescription = {
  guides?: Rect[];
  width: 1080;
  height: 1920;
  background: string;
  panels: ScenePanel[];
};
export function buildScene(
  p: Project,
  id: string,
  options: { includeText: boolean; frameId?: string; showSafeArea?: boolean },
): SceneDescription {
  const page = p.pages.find((s) => s.id === id);
  if (!page) throw Error("Страница не найдена");
  const rects = layoutPage(page);
  return {
    ...(options.showSafeArea
      ? {
          guides: page.frameIds.flatMap((id) => {
            const r = panelSafety(p, id).safeArea;
            return r ? [r] : [];
          }),
        }
      : {}),
    width: 1080,
    height: 1920,
    background: page.background,
    panels: panelOrder(page)
      .filter((id) => !options.frameId || id === options.frameId)
      .map((frameId) => {
        const f = p.frames[frameId],
          v = f?.variants.find((a) => a.id === f.activeVariantId),
          asset = v ? p.assets[v.assetId] : undefined,
          rect = rects.get(frameId)!;
        return {
          loop: f.loop,
          variantId: v?.id,
          elements: (v?.elements ?? [])
            .filter((e) => p.assets[e.assetId])
            .map((e) => ({ ...e, asset: p.assets[e.assetId] })),
          frameId,
          rect,
          appearance: panelAppearance(page, frameId),
          asset,
          crop: v?.crop,
          imageRect: asset && v ? coverFit(asset, rect, v.crop) : undefined,
          lettering: options.includeText ? (v?.lettering ?? []) : [],
        };
      }),
  };
}
