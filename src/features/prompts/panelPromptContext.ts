import type {
  Project,
  Character,
  Style,
  PanelLayout,
} from "../../shared/model";
import type { PromptConfig, PromptReference } from "../../shared/promptSchema";
import { panelAppearance } from "../pages/panelLayout";
import { panelSafety } from "../pages/panelSafety";
import { panelContour, type Point } from "../pages/panelContour";
import { layoutPolygon } from "../pages/layoutPolygons";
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
    orientation: string;
    safeArea?: { x: number; y: number; width: number; height: number };
    contour?: Point[];
    occluders: Point[][];
  };
  references: PromptReference[];
  hasPrevious: boolean;
};
function overlaps(a: PanelLayout, b: PanelLayout) {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  );
}
function collectGeometry(
  p: Project,
  id: string,
): PanelPromptContext["geometry"] {
  const page = p.pages.find((page) => page.frameIds.includes(id));
  if (!page) return;
  const panel = panelAppearance(page, id);
  const { safeArea: safe, occluders } = panelSafety(p, id);
  const aspectRatio = panel.width / panel.height;
  return {
    width: panel.width,
    height: panel.height,
    aspectRatio,
    shape: panel.shape,
    orientation:
      aspectRatio > 1.2
        ? "landscape"
        : aspectRatio < 0.83
          ? "portrait"
          : "square",
    safeArea: safe
      ? {
          x: (safe.x - panel.x) / panel.width,
          y: (safe.y - panel.y) / panel.height,
          width: safe.width / panel.width,
          height: safe.height / panel.height,
        }
      : undefined,
    contour: panelContour(panel),
    occluders: occluders
      .filter((other) => overlaps(panel, other))
      .map((other) =>
        layoutPolygon(other).map((point) => ({
          x: (point.x - panel.x) / panel.width,
          y: (point.y - panel.y) / panel.height,
        })),
      ),
  };
}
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
    geometry: collectGeometry(p, id),
    references: resolvePromptReferences(p, id, config),
    hasPrevious: !!frame.variants.find((v) => v.id === frame.activeVariantId),
  };
}
