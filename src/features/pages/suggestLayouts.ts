import type { Project } from "../../shared/model";
import { partitionPanels } from "./partitionPanels";
import {
  layoutContext,
  type LayoutContext,
  type LayoutSuggestion,
} from "./layoutContext";
import { quietLayouts } from "./rowLayouts";
import { layeredLayouts } from "./layeredLayouts";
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
        reason:
          "Кадры делят всю страницу; между ними только равномерные промежутки",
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
  const quiet = quietLayouts(context);
  if (!decorated || !quiet.length) return quiet;
  const base = quiet[0];
  // Deliberately reserve slots for different visual grammars. Otherwise the
  // aspect-ratio score crowds every non-grid composition out of the gallery.
  const shaped = partitionLayout(context, base);
  const layered = layeredLayouts(context, base);
  const picked: LayoutSuggestion[] = shaped ? [base, shaped] : [base];
  for (const mode of ["inside", "overlap"]) {
    const item = layered.find((s) => s.id.includes(`-${mode}-`));
    if (item) picked.push(item);
  }
  for (const candidate of quiet.slice(1)) {
    if (picked.length >= 4) break;
    picked.push(candidate);
  }
  return picked.slice(0, 4);
}
