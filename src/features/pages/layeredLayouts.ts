import type { PanelLayout } from "../../shared/model";
import { cutContour } from "./panelContour";
import {
  layoutContext,
  type LayoutContext,
  type LayoutSuggestion,
} from "./layoutContext";
import { quietLayouts } from "./rowLayouts";
type Pair = { i: number; same: boolean; priority: number };
type Mode = "inside" | "overlap";
function rankedPairs(context: LayoutContext): Pair[] {
  const { n, project, ids, shots } = context;
  return Array.from({ length: Math.max(0, n - 1) }, (_, i) => i + 1)
    .map((i) => {
      const before = project.frames[ids[i - 1]],
        after = project.frames[ids[i]];
      const same =
        !before.locationIds.length ||
        !after.locationIds.length ||
        before.locationIds.some((id) => after.locationIds.includes(id));
      return {
        i,
        same,
        priority:
          (shots[i].detail ? 4 : 0) +
          (shots[i - 1].wide ? 2 : 0) +
          (same ? 2 : 0) -
          shots[i].words / 15 +
          (after.insetSuitability === true ? 3 : 0) +
          (after.overlapSuitability === true ? 3 : 0),
      };
    })
    .sort((a, b) => b.priority - a.priority);
}
function hostLayout(context: LayoutContext, i: number) {
  const { project, page, ids, seed } = context;
  const reduced = structuredClone(project);
  reduced.pages.find((s) => s.id === page.id)!.frameIds = ids.filter(
    (id) => id !== ids[i],
  );
  const alternatives = quietLayouts(layoutContext(reduced, page.id, seed));
  const hostOptions = alternatives.filter(
    (layout) =>
      layout.panels[i - 1].width >= 330 && layout.panels[i - 1].height >= 280,
  );
  if (!hostOptions.length) return;
  return hostOptions[0];
}
function popupPosition(
  context: LayoutContext,
  host: PanelLayout,
  width: number,
  height: number,
  mode: Mode,
) {
  const { page } = context;
  let x = host.x + host.width - width - 16,
    y = host.y + host.height - height - 16;
  if (mode === "overlap") {
    x = host.x + host.width - width * 0.77;
    y = host.y + host.height - height * 0.77;
    if (x + width > 1080 - page.margin && host.x > page.margin + width * 0.23)
      x = host.x - width * 0.23;
    x = Math.max(page.margin, Math.min(1080 - page.margin - width, x));
    y = Math.max(page.margin, Math.min(1920 - page.margin - height, y));
    // If a bottom-edge host has nowhere to protrude, use its upper edge.
    if (
      x >= host.x &&
      x + width <= host.x + host.width &&
      y >= host.y &&
      y + height <= host.y + host.height &&
      host.y > page.margin + height * 0.23
    )
      y = host.y - height * 0.23;
  }
  return { x, y };
}
function layeredCandidate(
  context: LayoutContext,
  base: LayoutSuggestion,
  pair: Pair,
  mode: Mode,
  layout: LayoutSuggestion,
): LayoutSuggestion | undefined {
  const { page, n, shots, seed } = context;
  const i = pair.i,
    host = layout.panels[i - 1];
  const frame = context.project.frames[context.ids[i]];
  if (mode === "inside" && frame.insetSuitability === false) return;
  if (mode === "overlap" && frame.overlapSuitability === false) return;
  if (mode === "inside" && (!pair.same || shots[i - 1].words > 0)) return;
  const width = Math.max(150, host.width * 0.44),
    height = Math.max(120, host.height * 0.44);
  if (width * height > host.width * host.height * 0.26) return;
  const popup: PanelLayout = {
    ...popupPosition(context, host, width, height, mode),
    width,
    height,
    shape: mode === "inside" && shots[i].detail ? "ellipse" : "polygon",
    points: cutContour(seed + i),
    borderWidth: 9,
    borderColor: page.background,
    zIndex: n,
    role: mode === "inside" ? "inset" : "overlay",
  };
  const panels: PanelLayout[] = [];
  let k = 0;
  for (let j = 0; j < n; j++)
    panels.push(j === i ? popup : { ...layout.panels[k++], zIndex: j });
  return {
    ...base,
    id: `generated-${seed}-${mode}-${i}`,
    panels,
    ...layeredDescription(context, base, pair, mode),
  };
}
function layeredDescription(
  context: LayoutContext,
  base: LayoutSuggestion,
  pair: Pair,
  mode: Mode,
) {
  const { shots } = context;
  const i = pair.i;
  if (mode === "overlap")
    return {
      name: "Перекрытие кадров",
      reason: `Кадр ${i + 1} пересекает границу кадра ${i}; ${pair.same ? "последовательность действий" : "переход между сценами"}`,
      score: base.score + 0.25,
    };
  const detail = shots[i].detail && shots[i - 1].wide;
  return {
    name: detail ? "Деталь поверх общего плана" : "Кадр-окно внутри сцены",
    reason: `Кадр ${i + 1} внутри кадра ${i}: ${shots[i].detail ? "акцент на детали" : "ещё один момент той же сцены"}`,
    score: base.score + (detail ? -0.15 : 0.25),
  };
}

export function layeredLayouts(
  context: LayoutContext,
  base: LayoutSuggestion,
): LayoutSuggestion[] {
  const layered: LayoutSuggestion[] = [];
  for (const pair of rankedPairs(context)) {
    // Long text should get its own reading space; do not make a tiny caption.
    if (context.shots[pair.i].words > 35) continue;
    const layout = hostLayout(context, pair.i);
    if (!layout) continue;
    for (const mode of ["inside", "overlap"] as const) {
      const candidate = layeredCandidate(context, base, pair, mode, layout);
      if (candidate) layered.push(candidate);
    }
    if (layered.length >= 2) break;
  }
  return layered;
}
