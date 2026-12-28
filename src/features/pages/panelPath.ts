import type { PanelPath } from "../../shared/panelEngineSchema";
export function curvedPanelPath(): PanelPath {
  return [
    { op: "M", x: 0.18, y: 0 },
    { op: "L", x: 0.82, y: 0 },
    { op: "C", x1: 1, y1: 0, x2: 1, y2: 0.06, x: 1, y: 0.18 },
    { op: "L", x: 1, y: 0.82 },
    { op: "C", x1: 1, y1: 1, x2: 0.94, y2: 1, x: 0.82, y: 1 },
    { op: "L", x: 0.18, y: 1 },
    { op: "C", x1: 0, y1: 1, x2: 0, y2: 0.94, x: 0, y: 0.82 },
    { op: "L", x: 0, y: 0.18 },
    { op: "C", x1: 0, y1: 0, x2: 0.06, y2: 0, x: 0.18, y: 0 },
    { op: "Z" },
  ];
}
// The same flattened curve is used for clipping, picking, thumbnails and export.
export function flattenPanelPath(
  path: PanelPath,
): Array<{ x: number; y: number }> {
  const points: Array<{ x: number; y: number }> = [];
  let current = { x: 0, y: 0 };
  for (const command of path) {
    if (command.op === "Z") continue;
    if (command.op === "C") {
      for (let i = 1; i <= 16; i++) {
        const t = i / 16,
          s = 1 - t;
        points.push({
          x:
            s ** 3 * current.x +
            3 * s ** 2 * t * command.x1 +
            3 * s * t ** 2 * command.x2 +
            t ** 3 * command.x,
          y:
            s ** 3 * current.y +
            3 * s ** 2 * t * command.y1 +
            3 * s * t ** 2 * command.y2 +
            t ** 3 * command.y,
        });
      }
    } else points.push({ x: command.x, y: command.y });
    current = { x: command.x, y: command.y };
  }
  if (
    points.length > 1 &&
    Math.hypot(points[0].x - current.x, points[0].y - current.y) < 1e-8
  )
    points.pop();
  return points;
}
