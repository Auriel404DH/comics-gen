import type { PanelLayout, Rect } from "../../shared/model";
import type { Point } from "./panelContour";
export type PartitionShot = { weight: number; aspect: number };
export function polygonArea(points: Point[]): number {
  return (
    Math.abs(
      points.reduce((sum, p, i) => {
        const q = points[(i + 1) % points.length];
        return sum + p.x * q.y - q.x * p.y;
      }, 0),
    ) / 2
  );
}
function bounds(points: Point[]): Rect {
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const x = Math.min(...xs),
    y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
// Convex half-plane clipping keeps the two sides of every divider complementary.
function clip(
  points: Point[],
  nx: number,
  ny: number,
  offset: number,
): Point[] {
  const result: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    const da = nx * a.x + ny * a.y - offset,
      db = nx * b.x + ny * b.y - offset;
    if (da <= 1e-8) result.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      result.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return result;
}
export function splitRegion(
  points: Point[],
  nx: number,
  ny: number,
  fraction: number,
  gutter: number,
) {
  const length = Math.hypot(nx, ny);
  nx /= length;
  ny /= length;
  const projections = points.map((p) => nx * p.x + ny * p.y);
  let low = Math.min(...projections),
    high = Math.max(...projections);
  const target = polygonArea(points) * fraction;
  for (let i = 0; i < 36; i++) {
    const mid = (low + high) / 2;
    if (polygonArea(clip(points, nx, ny, mid)) < target) low = mid;
    else high = mid;
  }
  const offset = (low + high) / 2;
  return [
    clip(points, nx, ny, offset - gutter / 2),
    clip(points, -nx, -ny, -offset - gutter / 2),
  ];
}
function regionCost(points: Point[], shots: PartitionShot[]) {
  if (points.length < 3 || polygonArea(points) < 3600 * shots.length)
    return Infinity;
  const r = bounds(points);
  if (r.width < 60 || r.height < 60) return Infinity;
  const target = shots.reduce((s, p) => s + p.aspect, 0) / shots.length;
  let score = Infinity;
  for (let cols = 1; cols <= Math.min(3, shots.length); cols++) {
    const rows = Math.ceil(shots.length / cols);
    score = Math.min(
      score,
      Math.abs(Math.log(r.width / r.height / ((target * cols) / rows))),
    );
  }
  // Avoid very thin diagonal remnants whose bounding box looks deceptively big.
  return (
    score + Math.max(0, 0.52 - polygonArea(points) / (r.width * r.height)) * 3
  );
}
function dividerOption(
  region: Point[],
  items: PartitionShot[],
  index: number,
  fraction: number,
  vertical: boolean,
  depth: number,
  seed: number,
  gutter: number,
) {
  const sign = (seed + depth + index) % 2 === 0 ? 1 : -1;
  const slope =
    depth === 0 || (seed + depth + index) % 4 === 0
      ? sign * (0.16 + ((seed + depth * 3 + index) % 5) * 0.045)
      : 0;
  const nx = vertical ? 1 : slope,
    ny = vertical ? slope : 1;
  const [first, second] = splitRegion(region, nx, ny, fraction, gutter);
  const balance = Math.abs(index / items.length - 0.5) * 0.08;
  const score =
    regionCost(first, items.slice(0, index)) +
    regionCost(second, items.slice(index)) +
    balance;
  return { first, second, index, score };
}
function dividerOptions(
  region: Point[],
  items: PartitionShot[],
  depth: number,
  seed: number,
  gutter: number,
) {
  const sum = items.reduce((s, p) => s + p.weight, 0),
    options: Array<{
      first: Point[];
      second: Point[];
      index: number;
      score: number;
    }> = [];
  let weight = 0;
  for (let index = 1; index < items.length; index++) {
    weight += items[index - 1].weight;
    for (const vertical of [false, true]) {
      if (vertical && index > 1 && items.length - index > 1) continue;
      options.push(
        dividerOption(
          region,
          items,
          index,
          weight / sum,
          vertical,
          depth,
          seed,
          gutter,
        ),
      );
    }
  }
  return options;
}
export function partitionRegion(
  shots: PartitionShot[],
  root: Point[],
  gutter: number,
  seed = 0,
): PanelLayout[] {
  if (!shots.length) return [];
  let serial = 0;
  function divide(
    region: Point[],
    items: PartitionShot[],
    depth: number,
  ): Point[][] {
    if (items.length === 1) return [region];
    const options = dividerOptions(region, items, depth, seed, gutter);
    const best = options.sort((a, b) => a.score - b.score)[0];
    if (!best || !Number.isFinite(best.score))
      throw Error("Не удалось разделить страницу без слишком узких кадров");
    return [
      ...divide(best.first, items.slice(0, best.index), depth + 1),
      ...divide(best.second, items.slice(best.index), depth + 1),
    ];
  }
  return divide(root, shots, 0).map((points) => {
    const r = bounds(points);
    return {
      ...r,
      shape: "polygon",
      points: points.map((p) => ({
        x: Math.max(0, Math.min(1, (p.x - r.x) / r.width)),
        y: Math.max(0, Math.min(1, (p.y - r.y) / r.height)),
      })),
      borderWidth: 0,
      borderColor: "#ffffff",
      zIndex: serial++,
    };
  });
}
export function partitionPanels(
  shots: PartitionShot[],
  rect: Rect,
  gutter: number,
  seed = 0,
): PanelLayout[] {
  return partitionRegion(
    shots,
    [
      { x: rect.x, y: rect.y },
      { x: rect.x + rect.width, y: rect.y },
      { x: rect.x + rect.width, y: rect.y + rect.height },
      { x: rect.x, y: rect.y + rect.height },
    ],
    gutter,
    seed,
  );
}
