import Konva from "konva";
import { fontFamilyFor } from "../lettering/fonts";
import type { ScenePanel } from "./buildScene";
export function drawLettering(
  group: Konva.Group,
  outside: Konva.Group,
  p: ScenePanel,
) {
  const r = p.rect;
  for (const t of p.lettering) {
    const parent = t.clipToPanel === false ? outside : group;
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
    parent.add(tg);
    if (t.kind === "dialogue" && t.tail) {
      parent.add(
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
