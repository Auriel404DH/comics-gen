import Konva from "konva";
import type { ScenePanel } from "./buildScene";
export function drawPanelElements(
  panel: ScenePanel,
  clipped: Konva.Group,
  outside: Konva.Group,
  images: Map<string, HTMLImageElement>,
) {
  for (const e of panel.elements ?? []) {
    const r = panel.rect;
    (e.clipToPanel ? clipped : outside).add(
      new Konva.Image({
        x: e.rect.x * r.width,
        y: e.rect.y * r.height,
        width: e.rect.width * r.width,
        height: e.rect.height * r.height,
        image: images.get(e.assetId),
        opacity: e.opacity,
        name: "panel-element",
        elementId: e.id,
        frameId: panel.frameId,
      }),
    );
  }
}
