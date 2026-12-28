import type { LayoutContext, LayoutSuggestion } from "./layoutContext";
import { panelAppearance } from "./panelLayout";
import { convexHull, layoutPolygon, offsetPolygon } from "./layoutPolygons";
import { partitionRegion, polygonArea } from "./partitionPanels";
import { validateLayout } from "./layoutValidation";
import { polygonUnionArea } from "./polygonUnion";
import { scoreLayout } from "./layoutScoring";

export function lockedLayouts(context: LayoutContext): LayoutSuggestion[] {
  const { page, ids, seed, shots, w, h } = context;
  const locked = new Set(page.lockedFrameIds);
  const current = ids.map((id) => panelAppearance(page, id));
  const root = { x: page.margin, y: page.margin, width: w, height: h };
  const groups: number[][] = [];
  ids.forEach((id, i) => {
    if (locked.has(id)) return;
    if (!i || locked.has(ids[i - 1])) groups.push([]);
    groups.at(-1)!.push(i);
  });
  const candidates: LayoutSuggestion[] = [];
  for (let variation = 0; variation < 4; variation++) {
    const panels = structuredClone(current);
    for (const group of groups.filter((g) => g.length > 1)) {
      const hull = convexHull(group.flatMap((i) => layoutPolygon(current[i])));
      // Only repartition a contiguous free region; never bridge over a locked panel or a hole.
      const x = Math.min(...hull.map((p) => p.x)),
        y = Math.min(...hull.map((p) => p.y));
      const bounds = {
        x,
        y,
        width: Math.max(...hull.map((p) => p.x)) - x,
        height: Math.max(...hull.map((p) => p.y)) - y,
      };
      const free = group.map((i) =>
        offsetPolygon(layoutPolygon(current[i]), page.gutter / 2 + 0.01),
      );
      const uncovered =
        polygonUnionArea([...free, hull], bounds) -
        polygonUnionArea(free, bounds);
      if (polygonArea(hull) < 1 || uncovered > 0.1) continue;
      try {
        const fresh = partitionRegion(
          group.map((i) => shots[i]),
          hull,
          page.gutter,
          seed + variation * 7,
        );
        group.forEach((i, j) => {
          panels[i] = { ...fresh[j], zIndex: current[i].zIndex };
        });
      } catch {
        /* Keep this free region when its boundaries cannot support a new partition. */
      }
    }
    if (!validateLayout(panels, root, page.gutter).valid) continue;
    if (
      candidates.some(
        (c) => JSON.stringify(c.panels) === JSON.stringify(panels),
      )
    )
      continue;
    candidates.push({
      id: `generated-${seed}-locked-${variation}`,
      name: "Зафиксированные кадры сохранены",
      reason:
        "Меняются только непрерывные свободные области; порядок кадров сохранён",
      seed,
      score: scoreLayout(context, panels),
      panels,
      margin: page.margin,
      gutter: page.gutter,
      background: page.background,
    });
  }
  return candidates.sort((a, b) => a.score - b.score);
}
