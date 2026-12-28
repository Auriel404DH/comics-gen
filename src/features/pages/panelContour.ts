import type { PanelLayout } from "../../shared/model";
import { flattenPanelPath } from "./panelPath";
export type Point = { x: number; y: number };
// One contour shared by canvas clipping, borders, hit testing and thumbnails.
export function panelContour(
  panel: Pick<PanelLayout, "shape" | "points" | "path">,
): Point[] | undefined {
  if (panel.shape === "path" && panel.path) return flattenPanelPath(panel.path);
  if (panel.shape === "polygon")
    return (
      panel.points ?? [
        { x: 0.1, y: 0 },
        { x: 1, y: 0.04 },
        { x: 0.94, y: 1 },
        { x: 0, y: 0.91 },
      ]
    );
  if (panel.shape === "slant")
    return [
      { x: 0.12, y: 0 },
      { x: 1, y: 0 },
      { x: 0.88, y: 1 },
      { x: 0, y: 1 },
    ];
  return undefined;
}
export function insidePanel(
  panel: Pick<PanelLayout, "shape" | "points" | "path">,
  u: number,
  v: number,
) {
  if (u < 0 || u > 1 || v < 0 || v > 1) return false;
  if (panel.shape === "ellipse")
    return ((u - 0.5) * 2) ** 2 + ((v - 0.5) * 2) ** 2 <= 1;
  const points = panelContour(panel);
  if (!points) return true;
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i],
      b = points[j];
    if (
      a.y > v !== b.y > v &&
      u < ((b.x - a.x) * (v - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
}
export function cutContour(seed: number): Point[] {
  return seed % 2 === 0
    ? [
        { x: 0.08, y: 0 },
        { x: 0.91, y: 0.025 },
        { x: 1, y: 0.13 },
        { x: 0.96, y: 0.92 },
        { x: 0.82, y: 1 },
        { x: 0, y: 0.95 },
      ]
    : [
        { x: 0, y: 0.1 },
        { x: 0.86, y: 0 },
        { x: 1, y: 0.07 },
        { x: 0.95, y: 0.88 },
        { x: 0.89, y: 1 },
        { x: 0.04, y: 0.96 },
      ];
}
export function panelCenter(
  panel: Pick<PanelLayout, "shape" | "points" | "path">,
): Point {
  const points = panelContour(panel);
  if (!points) return { x: 0.5, y: 0.5 };
  let area = 0,
    x = 0,
    y = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length],
      cross = p.x * q.y - q.x * p.y;
    area += cross;
    x += (p.x + q.x) * cross;
    y += (p.y + q.y) * cross;
  });
  return Math.abs(area) < 1e-10
    ? { x: 0.5, y: 0.5 }
    : { x: x / (3 * area), y: y / (3 * area) };
}
