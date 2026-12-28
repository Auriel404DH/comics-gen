import Konva from "konva";
import type { SceneDescription } from "./buildScene";
import { changeProject } from "../projects/projectStore";
import type { ScenePanel } from "./buildScene";
function bindTailHandle(
  layer: Konva.Layer,
  panel: ScenePanel,
  frameId: string,
  textId?: string,
) {
  const t = panel.lettering.find((t) => t.id === textId);
  if (!t?.tail) return;
  const handle = new Konva.Circle({
    x: panel.rect.x + t.tail.x * panel.rect.width,
    y: panel.rect.y + t.tail.y * panel.rect.height,
    radius: 12,
    fill: "#bfe98a",
    stroke: "#27351b",
    strokeWidth: 2,
    draggable: true,
  });
  layer.add(handle);
  handle.on("dragend", () =>
    changeProject((q) => {
      const f = q.frames[frameId],
        v = f.variants.find((v) => v.id === f.activeVariantId)!,
        tt = v.lettering.find((t) => t.id === textId)!;
      tt.tail = {
        x: Math.max(
          0,
          Math.min(1, (handle.x() - panel.rect.x) / panel.rect.width),
        ),
        y: Math.max(
          0,
          Math.min(1, (handle.y() - panel.rect.y) / panel.rect.height),
        ),
      };
      return q;
    }),
  );
}
export function bindLetteringTransform(
  stage: Konva.Stage,
  scene: SceneDescription,
  frameId: string,
  textId?: string,
) {
  const panel = scene.panels.find((s) => s.frameId === frameId);
  if (!panel) return;
  const layer = stage.getLayers()[0];
  layer.add(
    new Konva.Rect({
      ...panel.rect,
      stroke: "#bfe98a",
      strokeWidth: 3,
      listening: false,
    }),
  );
  const tg = stage
    .find(".lettering")
    .find((n) => n.getAttr("textId") === textId);
  if (tg) {
    const tr = new Konva.Transformer({
      nodes: [tg],
      rotateEnabled: false,
      borderStroke: "#8fb965",
      anchorFill: "#d8f6ad",
      anchorSize: 14,
      boundBoxFunc: (old, b) => (b.width < 30 || b.height < 20 ? old : b),
    });
    layer.add(tr);
    tg.on("transformend", () => {
      const r = panel.rect;
      changeProject((q) => {
        const f = q.frames[frameId],
          v = f.variants.find((v) => v.id === f.activeVariantId)!,
          t = v.lettering.find((t) => t.id === textId)!;
        t.rect = {
          x: Math.max(t.clipToPanel === false ? -2 : 0, tg.x() / r.width),
          y: Math.max(t.clipToPanel === false ? -2 : 0, tg.y() / r.height),
          width: Math.min(1, t.rect.width * tg.scaleX()),
          height: Math.min(1, t.rect.height * tg.scaleY()),
        };
        return q;
      });
    });
    bindTailHandle(layer, panel, frameId, textId);
  }
  layer.draw();
}
