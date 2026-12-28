import { uid, type Project, type LayoutPreset } from "../../shared/model";
import { panelAppearance } from "./panelLayout";
import type { LayoutSuggestion } from "./layoutContext";
import { rememberLayout } from "./layoutHistory";
import { preserveCropBasis } from "./panelGeometry";
import { layoutPresetSchema } from "../../shared/projectSchema";
export function captureLayout(
  project: Project,
  pageId: string,
  name: string,
): LayoutPreset {
  const page = project.pages.find((s) => s.id === pageId)!;
  return {
    id: uid(),
    name: name.trim(),
    panels: page.frameIds.map((id) => panelAppearance(page, id)),
    background: page.background,
    margin: page.margin,
    gutter: page.gutter,
  };
}
export function applyLayout(
  project: Project,
  pageId: string,
  layout: LayoutPreset,
): Project {
  const p = structuredClone(project),
    page = p.pages.find((s) => s.id === pageId);
  if (!page || page.frameIds.length !== layout.panels.length)
    throw Error("Число кадров сетки не совпадает со страницей");
  layoutPresetSchema.parse(layout);
  for (const id of page.lockedFrameIds ?? []) {
    const index = page.frameIds.indexOf(id);
    if (
      index >= 0 &&
      JSON.stringify(panelAppearance(page, id)) !==
        JSON.stringify(layout.panels[index])
    )
      throw Error(
        "Разметка меняет зафиксированный кадр. Снимите фиксацию или выберите другой вариант.",
      );
  }
  rememberLayout(
    page,
    page.frameIds.map((id) => panelAppearance(page, id)),
  );
  for (const id of page.frameIds)
    preserveCropBasis(p.frames[id], panelAppearance(page, id));
  page.templateId = "custom";
  delete page.layoutNeedsAdaptation;
  page.panelLayouts = Object.fromEntries(
    page.frameIds.map((id, i) => [id, structuredClone(layout.panels[i])]),
  );
  page.margin = layout.margin;
  page.gutter = layout.gutter;
  page.background = layout.background;
  if ("seed" in layout)
    page.layoutGeneration = {
      seed: (layout as LayoutSuggestion).seed,
      name: layout.name,
    };
  else delete page.layoutGeneration;
  return p;
}
