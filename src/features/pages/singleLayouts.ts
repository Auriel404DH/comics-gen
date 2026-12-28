import type { LayoutContext, LayoutSuggestion } from "./layoutContext";
import { defaultPanel } from "./panelLayout";
export function singleLayouts(
  context: LayoutContext,
  base: LayoutSuggestion,
): LayoutSuggestion[] {
  const margins = [
    ...new Set([
      context.page.margin,
      0,
      Math.min(200, context.page.margin + 80),
    ]),
  ];
  return margins.map((margin, i) => ({
    ...base,
    id: `generated-${context.seed}-single-${margin}`,
    name:
      margin === 0
        ? "На всю страницу"
        : i === 0
          ? "Один большой кадр"
          : "Кадр с широкими полями",
    reason:
      margin === 0
        ? "Изображение до края страницы"
        : "Намеренные внешние поля вокруг одной панели",
    margin,
    score: i,
    panels: [
      defaultPanel(
        {
          x: margin,
          y: margin,
          width: 1080 - margin * 2,
          height: 1920 - margin * 2,
        },
        0,
      ),
    ],
  }));
}
