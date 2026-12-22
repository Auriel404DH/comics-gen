import type { Page, Rect } from "../../shared/model";
export function layoutPage(p: Page): Map<string, Rect> {
  const n = p.frameIds.length,
    out = new Map<string, Rect>();
  if (!n) return out;
  const cols = n === 1 ? 1 : 2,
    rows = Math.ceil(n / cols),
    w = 1080 - 2 * p.margin,
    h = 1920 - 2 * p.margin;
  const large = p.templateId.startsWith("hero") && n >= 3;
  const rowH = (h - (rows - 1) * p.gutter) / rows;
  let index = 0;
  if (large) {
    out.set(p.frameIds[index++], {
      x: p.margin,
      y: p.margin,
      width: w,
      height: rowH,
    });
  }
  const remaining = n - index,
    smallRows = large ? Math.ceil(remaining / 2) : rows;
  const top = large ? p.margin + rowH + p.gutter : p.margin;
  const available = large ? h - rowH - p.gutter : h;
  const sh = (available - (smallRows - 1) * p.gutter) / smallRows;
  for (let r = 0; r < smallRows; r++) {
    const count = Math.min(cols, n - index);
    const cw = (w - (count - 1) * p.gutter) / count;
    for (let c = 0; c < count; c++) {
      out.set(p.frameIds[index++], {
        x: p.margin + c * (cw + p.gutter),
        y: top + r * (sh + p.gutter),
        width: cw,
        height: sh,
      });
    }
  }
  return out;
}
