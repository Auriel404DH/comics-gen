import type { Project, Character, Style } from "../../shared/model";
import type { PromptConfig, PromptReference } from "../../shared/promptSchema";
import { panelAppearance } from "../pages/panelLayout";
import {
  frameVisualSchema,
  type FrameVisual,
} from "../../shared/frameVisualSchema";
import {
  resolvePromptReferences,
  selectReferenceIds,
} from "./referenceSelection";

export type PanelPromptContext = {
  frameId: string;
  config: PromptConfig;
  style: Style;
  characters: Character[];
  locations: Character[];
  action: string;
  composition: string;
  visual: FrameVisual;
  setting: string;
  details: string;
  geometry?: {
    width: number;
    height: number;
    aspectRatio: number;
    shape: string;
  };
  references: PromptReference[];
  hasPrevious: boolean;
};
export function promptConfig(
  p: Project,
  id: string,
  overrides: Partial<PromptConfig> = {},
): PromptConfig {
  const f = p.frames[id];
  return {
    mode: "initial",
    notes: "",
    detail: p.style.profile?.generationDefaults.promptMode ?? "compact",
    includeNames: false,
    referenceIds: f.referenceIds.length
      ? f.referenceIds
      : selectReferenceIds(p, id),
    ...f.prompt.config,
    ...overrides,
  };
}
export function collectPanelPromptContext(
  p: Project,
  id: string,
  config: PromptConfig,
): PanelPromptContext {
  const frame = p.frames[id];
  if (!frame) throw Error("Кадр не найден");
  const page = p.pages.find((page) => page.frameIds.includes(id)),
    panel = page && panelAppearance(page, id);
  return {
    frameId: id,
    config,
    style: structuredClone(p.style),
    action: frame.action,
    composition: frame.composition,
    visual: frameVisualSchema.parse(frame),
    characters: structuredClone(
      p.story.characters.filter((c) => frame.characterIds.includes(c.id)),
    ),
    locations: structuredClone(
      p.story.locations.filter((l) => frame.locationIds.includes(l.id)),
    ),
    setting: p.story.setting,
    details: p.story.details,
    ...(panel
      ? {
          geometry: {
            width: panel.width,
            height: panel.height,
            aspectRatio: panel.width / panel.height,
            shape: panel.shape,
          },
        }
      : {}),
    references: resolvePromptReferences(p, id, config),
    hasPrevious: !!frame.variants.find((v) => v.id === frame.activeVariantId),
  };
}
