import { useEffect, useRef } from "react";
import Konva from "konva";
import type { Project } from "../../shared/model";
import { buildScene } from "./buildScene";
import { drawScene, resolveImages } from "./drawScene";
import { changeProject, showError } from "../projects/projectStore";
export function SceneCanvas({
  project: p,
  pageId,
  frameId,
  textId,
  onSelect,
}: {
  project: Project;
  pageId: string;
  frameId?: string;
  textId?: string;
  onSelect: (frame: string, text?: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stage: Konva.Stage | undefined,
      cancel = false;
    const scene = buildScene(p, pageId, { includeText: true });
    resolveImages(scene, "editor")
      .then((images) => {
        if (cancel || !host.current) return;
        const width = Math.max(
            220,
            Math.min(
              620,
              host.current.parentElement!.clientWidth - 65,
              ((host.current.parentElement!.clientHeight - 56) * 1080) / 1920,
            ),
          ),
          scale = width / 1080;
        stage = drawScene(host.current, scene, images, scale, true);
        stage.on("click tap", (e) => {
          let node: Konva.Node = e.target;
          while (node && !node.getAttr("frameId") && node !== stage)
            node = node.parent!;
          const id = node?.getAttr("frameId");
          if (id) onSelect(id, node?.getAttr("textId"));
        });
        stage.find(".panel-image").forEach((node) => {
          const fid = node.getAttr("frameId");
          node.draggable(fid === frameId && !textId);
          node.on("dragend", () => {
            const panel = scene.panels.find((s) => s.frameId === fid)!;
            const imageRect = panel.imageRect!;
            changeProject((q) => {
              const f = q.frames[fid],
                v = f.variants.find((v) => v.id === f.activeVariantId)!;
              v.crop.offsetX += node.x() - (imageRect.x - panel.rect.x);
              v.crop.offsetY += node.y() - (imageRect.y - panel.rect.y);
              return q;
            });
          });
        });
        stage.find(".lettering").forEach((node) => {
          node.draggable(true);
          node.on("dragend", () => {
            const fid = node.getAttr("frameId"),
              tid = node.getAttr("textId"),
              r = scene.panels.find((s) => s.frameId === fid)!.rect;
            changeProject((q) => {
              const f = q.frames[fid],
                v = f.variants.find((v) => v.id === f.activeVariantId)!;
              const t = v.lettering.find((t) => t.id === tid)!;
              t.rect.x = Math.max(
                0,
                Math.min(1 - t.rect.width, node.x() / r.width),
              );
              t.rect.y = Math.max(
                0,
                Math.min(1 - t.rect.height, node.y() / r.height),
              );
              return q;
            });
          });
        });
        if (frameId) {
          const panel = scene.panels.find((s) => s.frameId === frameId);
          if (panel) {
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
                boundBoxFunc: (old, b) =>
                  b.width < 30 || b.height < 20 ? old : b,
              });
              layer.add(tr);
              tg.on("transformend", () => {
                const r = panel.rect;
                changeProject((q) => {
                  const f = q.frames[frameId],
                    v = f.variants.find((v) => v.id === f.activeVariantId)!,
                    t = v.lettering.find((t) => t.id === textId)!;
                  t.rect = {
                    x: Math.max(0, tg.x() / r.width),
                    y: Math.max(0, tg.y() / r.height),
                    width: Math.min(1, t.rect.width * tg.scaleX()),
                    height: Math.min(1, t.rect.height * tg.scaleY()),
                  };
                  return q;
                });
              });
              const t = panel.lettering.find((t) => t.id === textId);
              if (t?.tail) {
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
                        Math.min(
                          1,
                          (handle.x() - panel.rect.x) / panel.rect.width,
                        ),
                      ),
                      y: Math.max(
                        0,
                        Math.min(
                          1,
                          (handle.y() - panel.rect.y) / panel.rect.height,
                        ),
                      ),
                    };
                    return q;
                  }),
                );
              }
            }
            layer.draw();
          }
        }
      })
      .catch(showError);
    return () => {
      cancel = true;
      stage?.destroy();
    };
  }, [p, pageId, frameId, textId]);
  return <div ref={host} aria-label="Страница комикса" />;
}
