import type { Project, PanelLayout, Rect } from "../../shared/model";
import { panelAppearance, panelOrder } from "./panelLayout";
import { insidePanel, type Point } from "./panelContour";
import { layoutPolygon } from "./layoutPolygons";
import { cropGeometry } from "./panelGeometry";
function geometry(p: PanelLayout) {
  return { x: p.x, y: p.y, geometry: cropGeometry(p), safeInset: p.safeInset };
}
export function panelSafetyContext(p: Project, frameId: string) {
  const page = p.pages.find((s) => s.frameIds.includes(frameId));
  if (!page) throw Error("Кадр не найден на странице");
  const order = panelOrder(page),
    index = order.indexOf(frameId);
  return {
    panel: panelAppearance(page, frameId),
    occluders: order.slice(index + 1).map((id) => panelAppearance(page, id)),
  };
}
export function geometrySignature(p: Project, frameId: string): string {
  const c = panelSafetyContext(p, frameId);
  return JSON.stringify({
    panel: geometry(c.panel),
    occluders: c.occluders.map(geometry),
  });
}
function distance(point: Point, polygon: Point[]): number {
  return Math.min(
    ...polygon.map((a, i) => {
      const b = polygon[(i + 1) % polygon.length],
        dx = b.x - a.x,
        dy = b.y - a.y;
      const length = dx * dx + dy * dy;
      const t = length
        ? Math.max(
            0,
            Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length),
          )
        : 0;
      return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
    }),
  );
}
function contains(panel: PanelLayout, p: Point) {
  return insidePanel(
    panel,
    (p.x - panel.x) / panel.width,
    (p.y - panel.y) / panel.height,
  );
}
function largestSafeRect(cells: boolean[][]): Rect | undefined {
  const heights = new Array(cells[0].length).fill(0) as number[];
  let best: Rect | undefined,
    area = 0;
  cells.forEach((row, y) => {
    row.forEach((value, x) => (heights[x] = value ? heights[x] + 1 : 0));
    for (let x = 0; x < row.length; x++) {
      let height = heights[x];
      for (let right = x; right < row.length && height; right++) {
        height = Math.min(height, heights[right]);
        if (height * (right - x + 1) > area) {
          area = height * (right - x + 1);
          best = { x, y: y - height + 1, width: right - x + 1, height };
        }
      }
    }
  });
  return best;
}
export function panelSafety(p: Project, frameId: string) {
  const { panel, occluders } = panelSafetyContext(p, frameId);
  const polygon = layoutPolygon(panel),
    others = occluders.map((r) => ({ panel: r, polygon: layoutPolygon(r) }));
  const stepX = panel.width / 32,
    stepY = panel.height / 32,
    diagonal = Math.hypot(stepX, stepY) / 2;
  const inset = Math.min(panel.width, panel.height) * (panel.safeInset ?? 0.08);
  const cells = Array.from({ length: 32 }, (_, y) =>
    Array.from({ length: 32 }, (_, x) => {
      const point = {
        x: panel.x + (x + 0.5) * stepX,
        y: panel.y + (y + 0.5) * stepY,
      };
      return (
        contains(panel, point) &&
        distance(point, polygon) >= inset + diagonal &&
        !others.some(
          (o) =>
            contains(o.panel, point) ||
            distance(point, o.polygon) < diagonal + inset,
        )
      );
    }),
  );
  const r = largestSafeRect(cells);
  return {
    panel,
    occluders,
    safeArea: r
      ? {
          x: panel.x + r.x * stepX,
          y: panel.y + r.y * stepY,
          width: r.width * stepX,
          height: r.height * stepY,
        }
      : undefined,
  };
}
