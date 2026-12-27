import type { PanelLayout } from "../../shared/model";
import type { LayoutContext, LayoutSuggestion } from "./layoutContext";
function partitions(n: number): number[][] {
  if (!n) return [[]];
  return [1, 2, 3]
    .filter((k) => k <= n)
    .flatMap((k) => partitions(n - k).map((rest) => [k, ...rest]));
}
function rowPanels(
  context: LayoutContext,
  rows: number[],
  random: () => number,
) {
  const { shots, page, w, h, g } = context;
  let offset = 0;
  const rowShots = rows.map((count) => {
    const values = shots.slice(offset, offset + count);
    offset += count;
    return values;
  });
  const rowWeights = rowShots.map(
    (values) =>
      (values.reduce((sum, s) => sum + s.weight, 0) /
        Math.sqrt(values.length)) *
      (0.86 + random() * 0.28),
  );
  const total = rowWeights.reduce((a, b) => a + b, 0),
    available = h - g * (rows.length - 1);
  let y = page.margin,
    index = 0;
  const panels: PanelLayout[] = [];
  rows.forEach((count, row) => {
    const height = (available * rowWeights[row]) / total;
    const weights = rowShots[row].map(
      (s) => s.weight * (s.detail ? 0.85 : 1) * (0.85 + random() * 0.3),
    );
    const sum = weights.reduce((a, b) => a + b, 0);
    let x = page.margin;
    for (let c = 0; c < count; c++) {
      const width = ((w - g * (count - 1)) * weights[c]) / sum;
      panels.push({
        x,
        y,
        width,
        height,
        shape: "rectangle",
        borderWidth: 0,
        borderColor: "#ffffff",
        zIndex: index++,
      });
      x += width + g;
    }
    y += height + g;
  });
  return panels;
}
function scoreRows(
  context: LayoutContext,
  rows: number[],
  panels: PanelLayout[],
) {
  const { shots, n, project, ids } = context;
  const area = panels.reduce((s, p) => s + p.width * p.height, 0),
    importance = shots.reduce((s, p) => s + p.weight, 0);
  let score = panels.reduce(
    (value, p, i) =>
      value +
      Math.abs(Math.log(p.width / p.height / shots[i].aspect)) *
        shots[i].weight +
      Math.abs((p.width * p.height) / area - shots[i].weight / importance) * 5,
    0,
  );
  let cursor = 0;
  rows.forEach((count) => {
    for (let j = 0; j < count; j++) {
      if (shots[cursor + j].wide && count > 1) score += 1.2;
    }
    cursor += count;
    if (cursor < n) {
      const before = project.frames[ids[cursor - 1]],
        after = project.frames[ids[cursor]];
      if (
        before.locationIds.length &&
        after.locationIds.length &&
        !before.locationIds.some((id) => after.locationIds.includes(id))
      )
        score -= 0.45;
    }
  });
  return score;
}
function rowCandidate(
  context: LayoutContext,
  rows: number[],
  variation: number,
  random: () => number,
) {
  const { shots, seed, page, g } = context;
  const panels = rowPanels(context, rows, random);
  if (panels.some((p) => p.width < 120 || p.height < 90)) return;
  const score = scoreRows(context, rows, panels);
  const biggest = panels.reduce(
    (best, p, i) =>
      p.width * p.height > panels[best].width * panels[best].height ? i : best,
    0,
  );
  const reason =
    [...new Set(shots.map((s) => s.note).filter(Boolean))]
      .slice(0, 2)
      .join(" · ") || "Размеры учитывают реплики и последовательность кадров";
  return {
    id: `generated-${seed}-${rows.join("-")}-${variation}`,
    name: rows.every((r) => r === 1)
      ? "Широкая последовательность"
      : `Акцент на кадре ${biggest + 1}`,
    panels,
    background: page.background,
    margin: page.margin,
    gutter: g,
    seed,
    reason,
    score,
    topology: rows.join("-"),
  };
}
export function quietLayouts(context: LayoutContext): LayoutSuggestion[] {
  if (!context.n) return [];
  let state = (context.seed + 1) * 7919;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const candidates: Array<LayoutSuggestion & { topology: string }> = [];
  for (const rows of partitions(context.n)) {
    for (let variation = 0; variation < 3; variation++) {
      const candidate = rowCandidate(context, rows, variation, random);
      if (candidate) candidates.push(candidate);
    }
  }
  const sorted = candidates.sort((a, b) => a.score - b.score);
  const quiet: LayoutSuggestion[] = [];
  const topologies = new Set<string>();
  for (const item of sorted) {
    if (topologies.has(item.topology)) continue;
    quiet.push(item);
    topologies.add(item.topology);
    if (quiet.length === 4) break;
  }
  return quiet;
}
