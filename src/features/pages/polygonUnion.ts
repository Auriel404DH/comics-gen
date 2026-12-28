import type { Rect } from "../../shared/model";
import { cross } from "./layoutPolygons";
import type { Point } from "./panelContour";
type Edge = { a: Point; b: Point };
function crossingY(a: Edge, b: Edge): number | undefined {
  const u = { x: a.b.x - a.a.x, y: a.b.y - a.a.y };
  const v = { x: b.b.x - b.a.x, y: b.b.y - b.a.y };
  const denominator = cross(u, v);
  if (Math.abs(denominator) < 1e-9) return;
  const delta = { x: b.a.x - a.a.x, y: b.a.y - a.a.y };
  const t = cross(delta, v) / denominator,
    s = cross(delta, u) / denominator;
  if (t >= 0 && t <= 1 && s >= 0 && s <= 1) return a.a.y + u.y * t;
}
function sliceLength(polygons: Point[][], y: number, root: Rect): number {
  const intervals: number[][] = [];
  for (const poly of polygons) {
    const xs: number[] = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      if (a.y > y !== b.y > y)
        xs.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    });
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const left = Math.max(root.x, xs[i]),
        right = Math.min(root.x + root.width, xs[i + 1]);
      if (right > left) intervals.push([left, right]);
    }
  }
  intervals.sort((a, b) => a[0] - b[0]);
  let end = -Infinity,
    length = 0;
  for (const [left, right] of intervals) {
    length += Math.max(0, right - Math.max(left, end));
    end = Math.max(end, right);
  }
  return length;
}
// Edge intersections divide the sweep into slabs where union width is linear.
export function polygonUnionArea(polygons: Point[][], root: Rect): number {
  const box = [
    { x: root.x, y: root.y },
    { x: root.x + root.width, y: root.y },
    { x: root.x + root.width, y: root.y + root.height },
    { x: root.x, y: root.y + root.height },
  ];
  const edges = [...polygons, box].flatMap((p) =>
    p.map((a, i) => ({ a, b: p[(i + 1) % p.length] })),
  );
  const events = new Set([root.y, root.y + root.height]);
  for (let i = 0; i < edges.length; i++) {
    events.add(Math.max(root.y, Math.min(root.y + root.height, edges[i].a.y)));
    for (let j = i + 1; j < edges.length; j++) {
      const y = crossingY(edges[i], edges[j]);
      if (y !== undefined && y > root.y && y < root.y + root.height)
        events.add(y);
    }
  }
  const ys = [...events].sort((a, b) => a - b);
  let area = 0;
  for (let i = 1; i < ys.length; i++)
    area +=
      sliceLength(polygons, (ys[i - 1] + ys[i]) / 2, root) *
      (ys[i] - ys[i - 1]);
  return area;
}
