import Konva from "konva";
import type { SceneDescription } from "./buildScene";
import { changeProject } from "../projects/projectStore";
import { updatePanel } from "../pages/panelLayout";
export function bindPanelTransform(
  stage: Konva.Stage,
  scene: SceneDescription,
  pageId: string,
  frameId: string,
  snap: boolean,
  scale: number,
) {
  const panel = scene.panels.find((s) => s.frameId === frameId),
    layer = stage.getLayers()[0];
  const group = stage
    .find(".panel")
    .find((n) => n.getAttr("frameId") === frameId);
  if (!panel || !group) return;
  const r = panel.rect;
  const outside = stage
    .find(".panel-overflow")
    .find((n) => n.getAttr("frameId") === frameId);
  const proxy = new Konva.Rect({
    ...r,
    stroke: "#bfe98a",
    strokeWidth: 3,
    listening: false,
  });
  layer.add(proxy);
  const tr = new Konva.Transformer({
    nodes: [proxy],
    rotateEnabled: false,
    flipEnabled: false,
    keepRatio: false,
    ignoreStroke: true,
    anchorSize: 14,
    borderStroke: "#bfe98a",
    anchorFill: "#d8f6ad",
    boundBoxFunc: (old, b) =>
      b.width < 60 * scale || b.height < 60 * scale ? old : b,
  });
  layer.add(tr);
  const quantize = (n: number) => (snap ? Math.round(n / 12) * 12 : n);
  const commit = (resize: boolean) =>
    changeProject((q) =>
      updatePanel(q, pageId, frameId, {
        x: quantize(proxy.x()),
        y: quantize(proxy.y()),
        width: resize ? quantize(r.width * proxy.scaleX()) : r.width,
        height: resize ? quantize(r.height * proxy.scaleY()) : r.height,
      }),
    );
  group.draggable(true);
  group.on("dragmove", () => {
    proxy.position(group.position());
    outside?.position(group.position());
    layer.batchDraw();
  });
  group.on("dragend", () => commit(false));
  proxy.on("transform", () => {
    group.position(proxy.position());
    group.scale({ x: proxy.scaleX(), y: proxy.scaleY() });
    outside?.position(proxy.position());
    outside?.scale({ x: proxy.scaleX(), y: proxy.scaleY() });
  });
  proxy.on("transformend", () => commit(true));
  layer.draw();
}
