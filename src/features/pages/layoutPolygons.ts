import type { PanelLayout } from "../../shared/model";
import { panelContour, type Point } from "./panelContour";

export function layoutPolygon(panel: PanelLayout): Point[] {
  const points =
    panel.shape === "ellipse"
      ? Array.from({ length: 48 }, (_, i) => ({
          x: 0.5 + Math.cos((i * Math.PI) / 24) / 2,
          y: 0.5 + Math.sin((i * Math.PI) / 24) / 2,
        }))
      : (panelContour(panel) ?? [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 0, y: 1 },
        ]);
  return points.map((p) => ({
    x: panel.x + p.x * panel.width,
    y: panel.y + p.y * panel.height,
  }));
}
export function cross(a: Point, b: Point) {
  return a.x * b.y - a.y * b.x;
}
function turn(a: Point, b: Point, c: Point) {
  return cross({ x: b.x - a.x, y: b.y - a.y }, { x: c.x - a.x, y: c.y - a.y });
}
function onEdge(p: Point, a: Point, b: Point) {
  return (
    Math.abs(turn(a, b, p)) < 1e-8 &&
    p.x >= Math.min(a.x, b.x) - 1e-8 &&
    p.x <= Math.max(a.x, b.x) + 1e-8 &&
    p.y >= Math.min(a.y, b.y) - 1e-8 &&
    p.y <= Math.max(a.y, b.y) + 1e-8
  );
}
function edgesCross(a: Point, b: Point, c: Point, d: Point) {
  if (turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0)
    return true;
  return (
    onEdge(a, c, d) || onEdge(b, c, d) || onEdge(c, a, b) || onEdge(d, a, b)
  );
}
export function simplePolygon(points: Point[]): boolean {
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    if (Math.hypot(a.x - b.x, a.y - b.y) < 1e-8) return false;
    for (let j = i + 2; j < points.length; j++) {
      if (i === 0 && j === points.length - 1) continue;
      if (edgesCross(a, b, points[j], points[(j + 1) % points.length]))
        return false;
    }
  }
  return true;
}
export function offsetPolygon(points: Point[], distance: number): Point[] {
  const signed = points.reduce(
    (s, p, i) => s + cross(p, points[(i + 1) % points.length]),
    0,
  );
  const lines = points.map((p, i) => {
    const q = points[(i + 1) % points.length];
    const v = { x: q.x - p.x, y: q.y - p.y };
    const d = (distance * Math.sign(signed)) / Math.hypot(v.x, v.y);
    return { p: { x: p.x + v.y * d, y: p.y - v.x * d }, v };
  });
  return lines.map((b, i) => {
    const a = lines[(i + lines.length - 1) % lines.length];
    const denominator = cross(a.v, b.v);
    if (Math.abs(denominator) < 1e-8) return b.p;
    const t = cross({ x: b.p.x - a.p.x, y: b.p.y - a.p.y }, b.v) / denominator;
    return { x: a.p.x + t * a.v.x, y: a.p.y + t * a.v.y };
  });
}
export function convexHull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (items: Point[]) => {
    const result: Point[] = [];
    for (const p of items) {
      while (result.length > 1) {
        const a = result[result.length - 2],
          b = result[result.length - 1];
        if (
          cross(
            { x: b.x - a.x, y: b.y - a.y },
            { x: p.x - b.x, y: p.y - b.y },
          ) > 1e-8
        )
          break;
        result.pop();
      }
      result.push(p);
    }
    return result.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}
