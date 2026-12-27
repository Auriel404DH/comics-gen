import { panelContour, panelCenter } from "../pages/panelContour";
import Konva from "konva";
import { loadFonts, fontFamilyFor } from "../lettering/fonts";
import type { SceneDescription } from "./buildScene";
const previews = new Map<string, Promise<HTMLImageElement>>();
export async function resolveImages(
  scene: SceneDescription,
  quality: "editor" | "export" = "export",
): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  await Promise.all(
    scene.panels
      .filter((p) => p.asset)
      .map(async (p) => {
        const key = p.asset!.id + ":" + (p.asset!.editorPath ?? p.asset!.path);
        const load = async () => {
          const src = await window.comics.readAsset(
            p.asset!,
            false,
            quality === "editor",
          );
          const img = new Image();
          img.src = src;
          await img.decode();
          return img;
        };
        let task = quality === "editor" ? previews.get(key) : undefined;
        if (!task) {
          task = load();
          if (quality === "editor") {
            previews.set(key, task);
            task.catch(() => previews.delete(key));
            if (previews.size > 12)
              previews.delete(previews.keys().next().value!);
          }
        }
        const img = await task;
        map.set(p.asset!.id, img);
      }),
  );
  await loadFonts(
    scene.panels.flatMap((p) => p.lettering.map((t) => t.style.fontId)),
  );
  return map;
}
export function drawScene(
  container: HTMLDivElement,
  scene: SceneDescription,
  images: Map<string, HTMLImageElement>,
  scale = 1,
  interactive = false,
) {
  const stage = new Konva.Stage({
    container,
    width: 1080 * scale,
    height: 1920 * scale,
    scaleX: scale,
    scaleY: scale,
  });
  const layer = new Konva.Layer();
  stage.add(layer);
  layer.add(
    new Konva.Rect({
      x: 0,
      y: 0,
      width: 1080,
      height: 1920,
      fill: scene.background,
      listening: false,
    }),
  );
  for (const p of scene.panels) {
    const r = p.rect;
    const center = panelCenter(p.appearance ?? { shape: "rectangle" });
    const contour = panelContour(p.appearance ?? { shape: "rectangle" });
    const group = new Konva.Group({
      x: r.x,
      y: r.y,
      clipFunc: (ctx: Konva.Context) => {
        ctx.beginPath();
        if (p.appearance?.shape === "ellipse")
          ctx.ellipse(
            r.width / 2,
            r.height / 2,
            r.width / 2,
            r.height / 2,
            0,
            0,
            Math.PI * 2,
            false,
          );
        else if (contour) {
          contour.forEach((point, i) => {
            if (i === 0) ctx.moveTo(point.x * r.width, point.y * r.height);
            else ctx.lineTo(point.x * r.width, point.y * r.height);
          });
          ctx.closePath();
        } else ctx.rect(0, 0, r.width, r.height);
      },
      frameId: p.frameId,
      name: "panel",
    });
    layer.add(group);
    group.add(
      new Konva.Rect({
        width: r.width,
        height: r.height,
        fill: "#e8e8e4",
        name: "frame-hit",
        frameId: p.frameId,
      }),
    );
    if (p.asset && p.imageRect) {
      const i = p.imageRect;
      group.add(
        new Konva.Image({
          image: images.get(p.asset.id),
          x: i.x - r.x,
          y: i.y - r.y,
          width: i.width,
          height: i.height,
          name: "panel-image",
          frameId: p.frameId,
        }),
      );
    } else if (interactive)
      group.add(
        new Konva.Text({
          text: "＋ Добавить картинку",
          x: r.width * center.x - r.width * 0.3,
          y: r.height * center.y - 12,
          width: r.width * 0.6,
          align: "center",
          fontSize: 24,
          fill: "#9d9e9a",
          listening: false,
        }),
      );
    for (const t of p.lettering) {
      const x = t.rect.x * r.width,
        y = t.rect.y * r.height,
        w = t.rect.width * r.width,
        h = t.rect.height * r.height;
      const tg = new Konva.Group({
        x,
        y,
        name: "lettering",
        frameId: p.frameId,
        textId: t.id,
      });
      group.add(tg);
      if (t.kind === "dialogue" && t.tail) {
        group.add(
          new Konva.Line({
            x,
            y,
            points: [
              w * 0.35,
              h - 1,
              t.tail.x * r.width - x,
              t.tail.y * r.height - y,
              w * 0.55,
              h - 1,
            ],
            fill: t.style.background,
            stroke: t.style.borderColor,
            strokeWidth: t.style.borderWidth,
            closed: true,
            listening: false,
          }),
        );
      }
      if (t.kind !== "sfx")
        tg.add(
          new Konva.Rect({
            width: w,
            height: h,
            fill: t.style.background,
            stroke: t.style.borderColor,
            strokeWidth: t.style.borderWidth,
            cornerRadius: t.kind === "dialogue" ? Math.min(35, h * 0.35) : 0,
            name: "text-box",
          }),
        );
      tg.add(
        new Konva.Text({
          text: t.text,
          width: w,
          height: h,
          fontFamily: fontFamilyFor(t.style.fontId),
          fontSize: t.style.fontSize,
          fill: t.style.color,
          align: t.style.align,
          verticalAlign: "middle",
          padding: t.kind === "sfx" ? 2 : 12,
          lineHeight: 1.2,
          stroke: t.style.outlineWidth ? t.style.outlineColor : undefined,
          strokeWidth: t.style.outlineWidth,
          fillAfterStrokeEnabled: true,
          name: "text-content",
        }),
      );
    }
    const border = p.appearance?.borderWidth ?? 0;
    if (border > 0) {
      const shape = p.appearance?.shape;
      const attrs = {
        stroke: p.appearance!.borderColor,
        strokeWidth: border * 2,
        listening: false,
      };
      if (shape === "ellipse")
        group.add(
          new Konva.Ellipse({
            ...attrs,
            x: r.width / 2,
            y: r.height / 2,
            radiusX: r.width / 2,
            radiusY: r.height / 2,
          }),
        );
      else if (contour)
        group.add(
          new Konva.Line({
            ...attrs,
            points: contour.flatMap((point) => [
              point.x * r.width,
              point.y * r.height,
            ]),
            closed: true,
          }),
        );
      else
        group.add(
          new Konva.Rect({ ...attrs, width: r.width, height: r.height }),
        );
    }
  }
  layer.draw();
  return stage;
}
