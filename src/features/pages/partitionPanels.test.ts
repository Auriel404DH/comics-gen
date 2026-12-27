import { it, expect } from "vitest";
import { partitionPanels, polygonArea, splitRegion } from "./partitionPanels";
import { insidePanel, type Point } from "./panelContour";
import { panelLayoutSchema } from "../../shared/projectSchema";
const root = { x: 32, y: 32, width: 1016, height: 1856 };
function globalPoints(panel: ReturnType<typeof partitionPanels>[number]) {
  return panel.points!.map((p) => ({
    x: panel.x + p.x * panel.width,
    y: panel.y + p.y * panel.height,
  }));
}
function edgeDistance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    length = dx * dx + dy * dy;
  const t = length
    ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length))
    : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
it("partitions the entire page without gaps or overlaps when gutter is zero", () => {
  for (let n = 2; n <= 8; n++)
    for (let seed = 0; seed < 6; seed++) {
      const panels = partitionPanels(
        Array.from({ length: n }, (_, i) => ({
          weight: 1 + (i % 3) * 0.4,
          aspect: i % 2 ? 1 : 2,
        })),
        root,
        0,
        seed,
      );
      expect(panels).toHaveLength(n);
      expect(
        panels.reduce((sum, p) => sum + polygonArea(globalPoints(p)), 0),
      ).toBeCloseTo(root.width * root.height, 3);
      for (const panel of panels)
        expect(panelLayoutSchema.safeParse(panel).success).toBe(true);
      for (let y = root.y + 13; y < root.y + root.height; y += 71)
        for (let x = root.x + 17; x < root.x + root.width; x += 61) {
          const count = panels.filter((p) =>
            insidePanel(p, (x - p.x) / p.width, (y - p.y) / p.height),
          ).length;
          expect(count).toBe(1);
        }
    }
});
it("leaves only narrow divider gutters instead of blank wedges", () => {
  const gutter = 20;
  for (let n = 2; n <= 8; n++)
    for (let seed = 0; seed < 5; seed++) {
      const panels = partitionPanels(
        Array.from({ length: n }, (_, i) => ({
          weight: 1 + i * 0.12,
          aspect: i % 2 ? 1.2 : 1.9,
        })),
        root,
        gutter,
        seed,
      );
      const polygons = panels.map(globalPoints);
      for (let y = root.y + 7; y < root.y + root.height; y += 37)
        for (let x = root.x + 11; x < root.x + root.width; x += 41) {
          const covered = panels.filter((p) =>
            insidePanel(p, (x - p.x) / p.width, (y - p.y) / p.height),
          );
          expect(covered.length).toBeLessThanOrEqual(1);
          if (covered.length) continue;
          const distance = Math.min(
            ...polygons.flatMap((poly) =>
              poly.map((a, i) =>
                edgeDistance({ x, y }, a, poly[(i + 1) % poly.length]),
              ),
            ),
          );
          expect(distance).toBeLessThan(gutter * 1.1);
        }
    }
});
it("makes the two sides of a diagonal complementary with a constant perpendicular gutter", () => {
  const square = [
    { x: 0, y: 0 },
    { x: 1000, y: 0 },
    { x: 1000, y: 1000 },
    { x: 0, y: 1000 },
  ];
  const [first, second] = splitRegion(square, 1, 1, 0.5, 20);
  expect(polygonArea(first) + polygonArea(second)).toBeCloseTo(
    1e6 - 20000 * Math.SQRT2 + 200,
    2,
  );
  const a = Math.max(...first.map((p) => (p.x + p.y) / Math.SQRT2));
  const b = Math.min(...second.map((p) => (p.x + p.y) / Math.SQRT2));
  expect(b - a).toBeCloseTo(20, 6);
});
