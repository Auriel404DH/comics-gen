import {
  uid,
  type ScriptText,
  type Style,
  type Rect,
  type Lettering,
} from "../../shared/model";
import { measureLettering } from "./textMetrics";

export function fitLettering(t: Lettering, frame: Rect): Rect {
  const size = measureLettering(t, frame.width * 0.84);
  const width = size.width / frame.width,
    height = Math.min(0.92, size.height / frame.height);
  return {
    x:
      t.clipToPanel === false
        ? t.rect.x
        : Math.max(0, Math.min(1 - width, t.rect.x)),
    y:
      t.clipToPanel === false
        ? t.rect.y
        : Math.max(0, Math.min(1 - height, t.rect.y)),
    width,
    height,
  };
}
export function layoutLettering(
  texts: ScriptText[],
  style: Style,
  frame: Rect,
): Lettering[] {
  const items = texts.filter((t) => t.text.trim());
  let y = 0.04;
  return items.map((t) => {
    const font = style.letteringDefaults[t.kind];
    const lettering: Lettering = {
      id: uid(),
      sourceTextId: t.id,
      kind: t.kind,
      text: t.text,
      rect: { x: 0.08, y, width: 0, height: 0 },
      style: structuredClone(font),
    };
    lettering.rect = fitLettering(lettering, frame);
    const rect = lettering.rect;
    if (t.kind === "dialogue")
      lettering.tail = {
        x: rect.x + rect.width * 0.4,
        y: Math.min(
          0.98,
          rect.y +
            rect.height +
            Math.min(24, font.fontSize * 0.8) / frame.height,
        ),
      };
    y += rect.height + 0.025;
    return lettering;
  });
}
export function textOverflows(t: Lettering, frame: Rect): boolean {
  const size = measureLettering(t, t.rect.width * frame.width);
  return (
    size.height > t.rect.height * frame.height + 0.5 ||
    t.rect.y + t.rect.height > 1 ||
    t.rect.x + t.rect.width > 1
  );
}
