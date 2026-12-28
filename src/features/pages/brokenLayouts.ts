import type { LayoutContext, LayoutSuggestion } from "./layoutContext";
export function brokenLayout(
  context: LayoutContext,
  base: LayoutSuggestion,
): LayoutSuggestion {
  const { n, w, h, page, seed, shots } = context;
  const total = shots.reduce((s, p) => s + p.weight, 0);
  const cuts = [
    [
      { x: 0, y: 0 },
      { x: w, y: 0 },
    ],
  ];
  let weight = 0;
  for (let i = 1; i < n; i++) {
    weight += shots[i - 1].weight;
    const y = (h * weight) / total;
    const bend = Math.min(28, (h / n) * 0.08) * ((seed + i) % 2 ? 1 : -1);
    cuts.push([
      { x: 0, y },
      { x: w * 0.4, y: y + bend },
      { x: w * 0.65, y: y - bend },
      { x: w, y },
    ]);
  }
  cuts.push([
    { x: 0, y: h },
    { x: w, y: h },
  ]);
  return {
    ...base,
    id: `generated-${seed}-broken`,
    name: "Ломаные общие границы",
    gutter: 0,
    reason: `${base.reason}. Смежные ломаные контуры без пустых клиньев; намеренно без промежутков`,
    panels: Array.from({ length: n }, (_, i) => {
      const points = [...cuts[i], ...[...cuts[i + 1]].reverse()];
      const top = Math.min(...points.map((p) => p.y)),
        bottom = Math.max(...points.map((p) => p.y));
      return {
        x: page.margin,
        y: page.margin + top,
        width: w,
        height: bottom - top,
        shape: "polygon",
        points: points.map((p) => ({
          x: p.x / w,
          y: (p.y - top) / (bottom - top),
        })),
        borderWidth: 0,
        borderColor: page.background,
        zIndex: i,
      };
    }),
  };
}
