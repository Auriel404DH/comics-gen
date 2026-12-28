import type { PanelLayout, Rect } from "../../shared/model";
import { panelLayoutSchema } from "../../shared/projectSchema";
import { layoutPolygon, offsetPolygon, simplePolygon } from "./layoutPolygons";
import { polygonUnionArea } from "./polygonUnion";
import { polygonArea } from "./partitionPanels";

export function unionArea(panels: PanelLayout[], root: Rect): number {
  return polygonUnionArea(panels.map(layoutPolygon), root);
}
function reversedReading(a: PanelLayout, b: PanelLayout): boolean {
  if (b.y + b.height <= a.y + 1) return true;
  const overlap = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return (
    b.x + b.width <= a.x + 1 && overlap > Math.min(a.height, b.height) * 0.3
  );
}
export function validateLayout(
  panels: PanelLayout[],
  root: Rect,
  gutter: number,
) {
  const issues: string[] = [];
  if (
    !panels.length ||
    panels.some((p) => !panelLayoutSchema.safeParse(p).success)
  )
    return { valid: false, issues: ["geometry"], coverage: 0 };
  const polygons = panels.map(layoutPolygon);
  if (polygons.some((p) => !simplePolygon(p)))
    return { valid: false, issues: ["geometry"], coverage: 0 };
  if (
    panels.some(
      (p, i) =>
        p.width < 120 || p.height < 90 || polygonArea(polygons[i]) < 3600,
    )
  )
    issues.push("size");
  const covered = polygonUnionArea(
    polygons.map((poly) => offsetPolygon(poly, gutter / 2 + 0.01)),
    root,
  );
  const coverage = covered / (root.width * root.height);
  if (!Number.isFinite(coverage) || coverage < 1 - 1e-7)
    issues.push("coverage");
  const base = panels.filter((p) => !p.role || p.role === "base");
  const sum = base.reduce(
    (s, p) => s + polygonUnionArea([layoutPolygon(p)], root),
    0,
  );
  if (sum - unionArea(base, root) > 0.1) issues.push("overlap");
  for (let i = 1; i < base.length; i++)
    if (reversedReading(base[i - 1], base[i])) issues.push("reading-order");
  const page = { x: 0, y: 0, width: 1080, height: 1920 };
  panels.forEach((p, i) => {
    const higher = polygons.filter((_, j) => panels[j].zIndex > p.zIndex);
    const visible =
      polygonUnionArea([...higher, polygons[i]], page) -
      polygonUnionArea(higher, page);
    if (visible < polygonArea(polygons[i]) * 0.5) issues.push("visibility");
  });
  return { valid: issues.length === 0, issues: [...new Set(issues)], coverage };
}
