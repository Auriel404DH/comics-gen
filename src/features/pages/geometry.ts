import type { Page, Rect } from "../../shared/model";

function layoutContext(p: Page) {
  const n = p.frameIds.length;
  const cols = n === 1 ? 1 : 2;
  return {
    n,
    cols,
    rows: Math.ceil(n / cols),
    w: 1080 - 2 * p.margin,
    h: 1920 - 2 * p.margin,
    out: new Map<string, Rect>(),
  };
}
function customLayout(p: Page): Map<string, Rect> {
  const fallback = layoutPage({
    ...p,
    templateId: `grid-${p.frameIds.length}`,
  });
  return new Map(
    p.frameIds.map((id) => {
      const r = p.panelLayouts?.[id] ?? fallback.get(id)!;
      return [id, { x: r.x, y: r.y, width: r.width, height: r.height }];
    }),
  );
}
function cinemaLayout(p: Page): Map<string, Rect> {
  const { n, w, h, out } = layoutContext(p);
  const heights = Array.from({ length: n }, (_, i) =>
    i === 0 || i === n - 1 ? 1.5 : 1,
  );
  const unit = (h - (n - 1) * p.gutter) / heights.reduce((a, b) => a + b, 0);
  let y = p.margin;
  p.frameIds.forEach((id, i) => {
    const height = unit * heights[i];
    out.set(id, { x: p.margin, y, width: w, height });
    y += height + p.gutter;
  });
  return out;
}
function insetLayout(p: Page): Map<string, Rect> {
  const { n, w, h, out } = layoutContext(p);
  out.set(p.frameIds[0], {
    x: p.margin,
    y: p.margin,
    width: w,
    height: h * (n > 2 ? 0.68 : 1),
  });
  out.set(p.frameIds[1], {
    x: p.margin + w * 0.6,
    y: p.margin + h * 0.4,
    width: w * 0.35,
    height: h * 0.22,
  });
  if (n > 2) {
    const lower = layoutPage({
      ...p,
      templateId: `grid-${n - 2}`,
      frameIds: p.frameIds.slice(2),
    });
    for (const [id, r] of lower)
      out.set(id, {
        x: r.x,
        y: p.margin + h * 0.72 + ((r.y - p.margin) / h) * (h * 0.28),
        width: r.width,
        height: (r.height / h) * (h * 0.28),
      });
  }
  return out;
}
function focusLayout(p: Page): Map<string, Rect> {
  const { n, w, h, out } = layoutContext(p);
  const bigW = (w - p.gutter) * 0.63,
    smallW = w - p.gutter - bigW,
    headH = n > 3 ? h * 0.6 : h;
  out.set(p.frameIds[0], {
    x: p.margin,
    y: p.margin,
    width: bigW,
    height: headH,
  });
  const rightH = (headH - p.gutter) / 2;
  [1, 2].forEach((i) =>
    out.set(p.frameIds[i], {
      x: p.margin + bigW + p.gutter,
      y: p.margin + (i - 1) * (rightH + p.gutter),
      width: smallW,
      height: rightH,
    }),
  );
  if (n > 3) {
    const lower = layoutPage({
      ...p,
      templateId: `grid-${n - 3}`,
      frameIds: p.frameIds.slice(3),
    });
    const top = p.margin + h * 0.6 + p.gutter,
      available = h * 0.4 - p.gutter;
    for (const [id, r] of lower)
      out.set(id, {
        x: r.x,
        y: top + ((r.y - p.margin) / h) * available,
        width: r.width,
        height: (r.height / h) * available,
      });
  }
  return out;
}
function gridLayout(p: Page): Map<string, Rect> {
  const { n, cols, rows, w, h, out } = layoutContext(p);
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
export function layoutPage(p: Page): Map<string, Rect> {
  if (p.templateId === "custom") return customLayout(p);
  if (!p.frameIds.length) return new Map();
  if (p.templateId.startsWith("cinema")) return cinemaLayout(p);
  if (p.templateId.startsWith("inset") && p.frameIds.length >= 2)
    return insetLayout(p);
  if (p.templateId.startsWith("focus") && p.frameIds.length >= 3)
    return focusLayout(p);
  return gridLayout(p);
}
