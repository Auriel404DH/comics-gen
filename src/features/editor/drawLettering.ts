import Konva from "konva";
import { fontFamilyFor } from "../lettering/fonts";
import type { ScenePanel } from "./buildScene";
import { bubbleTail } from "../lettering/bubbleTail";
import type { Lettering, Rect } from "../../shared/model";
function drawBubble(
  parent: Konva.Group,
  tg: Konva.Group,
  t: Lettering,
  r: Rect,
) {
  const x = tg.x(),
    y = tg.y(),
    w = t.rect.width * r.width,
    h = t.rect.height * r.height;
  const tail =
    t.kind === "dialogue" && t.tail
      ? bubbleTail(w, h, {
          x: t.tail.x * r.width - x,
          y: t.tail.y * r.height - y,
        })
      : undefined;
  if (tail) {
    parent.add(
      new Konva.Line({
        x,
        y,
        points: tail.points,
        fill: t.style.background,
        stroke: t.style.borderColor,
        strokeWidth: t.style.borderWidth,
        closed: true,
        listening: false,
      }),
    );
  }
  parent.add(tg);
  tg.add(
    new Konva.Rect({
      width: w,
      height: h,
      fill: t.style.background,
      stroke: t.style.borderColor,
      strokeWidth: t.style.borderWidth,
      cornerRadius:
        t.kind === "dialogue" ? Math.min(35, h * 0.35, w * 0.35) : 0,
      name: "text-box",
    }),
  );
  if (tail)
    tg.add(
      new Konva.Line({
        points: [
          tail.points[0],
          tail.points[1],
          tail.points[4],
          tail.points[5],
        ],
        stroke: t.style.background,
        strokeWidth: t.style.borderWidth + 1,
        listening: false,
      }),
    );
}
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
    if (t.kind === "sfx") parent.add(tg);
    else drawBubble(parent, tg, t, r);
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
