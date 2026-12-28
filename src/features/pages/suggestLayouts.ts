import type { Project } from "../../shared/model";
import { partitionPanels } from "./partitionPanels";
import {
  layoutContext,
  type LayoutContext,
  type LayoutSuggestion,
} from "./layoutContext";
import { quietLayouts } from "./rowLayouts";
import { layeredLayouts } from "./layeredLayouts";
import { validateLayout } from "./layoutValidation";
import { scoreLayout } from "./layoutScoring";
import { singleLayouts } from "./singleLayouts";
import { lockedLayouts } from "./lockedLayouts";
import { brokenLayout } from "./brokenLayouts";
export { describeShot } from "./layoutContext";
export type { LayoutSuggestion } from "./layoutContext";
export { captureLayout, applyLayout } from "./layoutPresets";
function partitionLayout(
  context: LayoutContext,
  base: LayoutSuggestion,
): LayoutSuggestion | undefined {
  const { n, seed, shots, page, w, h, g } = context;
  if (n > 1) {
    try {
      return {
        ...base,
        id: `generated-${seed}-partition`,
        name: "Общие косые границы",
        reason: `${base.reason}. Кадры делят всю страницу; между ними только равномерные промежутки`,
        score: base.score + 0.15,
        panels: partitionPanels(
          shots,
          { x: page.margin, y: page.margin, width: w, height: h },
          g,
          seed,
        ),
      };
    } catch {
      /* An extreme margin/gutter combination can leave too little room. Keep full-area rectangular alternatives. */
    }
  }
}
export function suggestLayouts(
  project: Project,
  pageId: string,
  seed = 0,
  decorated = true,
): LayoutSuggestion[] {
  const context = layoutContext(project, pageId, seed);
  if (context.page.lockedFrameIds?.some((id) => context.ids.includes(id)))
    return lockedLayouts(context);
  const quiet = quietLayouts(context);
  if (!quiet.length) return [];
  if (context.n === 1) return singleLayouts(context, quiet[0]);
  const valid = (layout: LayoutSuggestion) => {
    const m = layout.margin;
    return validateLayout(
      layout.panels,
      { x: m, y: m, width: 1080 - m * 2, height: 1920 - m * 2 },
      layout.gutter,
    ).valid;
  };
  const ranked = (layouts: LayoutSuggestion[]) =>
    layouts
      .filter(valid)
      .map((s) => ({ ...s, score: scoreLayout(context, s.panels) }))
      .sort((a, b) => a.score - b.score);
  const plain = ranked(quiet);
  if (!decorated || !plain.length) return plain;
  const base = plain[0];
  // Deliberately reserve slots for different visual grammars. Otherwise the
  // aspect-ratio score crowds every non-grid composition out of the gallery.
  const diagonal = partitionLayout(context, base);
  const shaped = ranked([
    ...(diagonal ? [diagonal] : []),
    brokenLayout(context, base),
  ])[0];
  const layered = ranked(layeredLayouts(context, base));
  const picked: LayoutSuggestion[] = shaped ? [base, shaped] : [base];
  for (const mode of ["inside", "overlap"]) {
    const item = layered.find((s) => s.id.includes(`-${mode}-`));
    if (item) picked.push(item);
  }
  for (const candidate of plain.slice(1)) {
    if (picked.length >= 4) break;
    picked.push(candidate);
  }
  return picked.slice(0, 4).sort((a, b) => a.score - b.score);
}
