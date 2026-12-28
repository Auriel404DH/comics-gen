import type { LayoutContext } from "./layoutContext";
import type { PanelLayout } from "../../shared/model";
import { layoutPolygon } from "./layoutPolygons";
import { polygonArea } from "./partitionPanels";
export function scoreLayout(
  context: LayoutContext,
  panels: PanelLayout[],
): number {
  const areas = panels.map((p) => polygonArea(layoutPolygon(p)));
  const area = areas.reduce((a, b) => a + b, 0);
  const weight = context.shots.reduce((a, b) => a + b.weight, 0);
  return panels.reduce((sum, p, i) => {
    const shot = context.shots[i];
    const aspect = Math.abs(Math.log(p.width / p.height / shot.aspect));
    const emphasis = Math.abs(areas[i] / area - shot.weight / weight) * 5;
    return sum + aspect * shot.weight + emphasis;
  }, 0);
}
