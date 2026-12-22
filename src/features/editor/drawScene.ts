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
    const group = new Konva.Group({
      x: r.x,
      y: r.y,
      clipX: 0,
      clipY: 0,
      clipWidth: r.width,
      clipHeight: r.height,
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
          x: 10,
          y: r.height / 2,
          width: r.width - 20,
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
  }
  layer.draw();
  return stage;
}
