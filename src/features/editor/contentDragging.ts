import type Konva from "konva";
import type { SceneDescription } from "./buildScene";
import { changeProject } from "../projects/projectStore";
import { updateCrop } from "../frames/cropCommands";
export function bindContentDragging(
  stage: Konva.Stage,
  scene: SceneDescription,
  compose: boolean,
  frameId?: string,
  textId?: string,
) {
  stage.find(".panel-image").forEach((node) => {
    const fid = node.getAttr("frameId");
    node.draggable(!compose && fid === frameId && !textId);
    node.on("dragend", () => {
      const panel = scene.panels.find((s) => s.frameId === fid)!;
      const imageRect = panel.imageRect!;
      changeProject((q) => {
        const f = q.frames[fid],
          v = f.variants.find((v) => v.id === f.activeVariantId)!;
        return updateCrop(q, fid, {
          offsetX: v.crop.offsetX + node.x() - (imageRect.x - panel.rect.x),
          offsetY: v.crop.offsetY + node.y() - (imageRect.y - panel.rect.y),
        });
      });
    });
  });
  stage.find(".lettering").forEach((node) => {
    node.draggable(!compose);
    node.on("dragend", () => {
      const fid = node.getAttr("frameId"),
        tid = node.getAttr("textId"),
        r = scene.panels.find((s) => s.frameId === fid)!.rect;
      changeProject((q) => {
        const f = q.frames[fid],
          v = f.variants.find((v) => v.id === f.activeVariantId)!;
        const t = v.lettering.find((t) => t.id === tid)!;
        t.rect.x =
          t.clipToPanel === false
            ? Math.max(-2, Math.min(2, node.x() / r.width))
            : Math.max(0, Math.min(1 - t.rect.width, node.x() / r.width));
        t.rect.y =
          t.clipToPanel === false
            ? Math.max(-2, Math.min(2, node.y() / r.height))
            : Math.max(0, Math.min(1 - t.rect.height, node.y() / r.height));
        return q;
      });
    });
  });
}
