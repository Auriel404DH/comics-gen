import type { Project, Style } from "../../shared/model";
import type { PromptConfig } from "../../shared/promptSchema";
import { collectPanelPromptContext, promptConfig } from "./panelPromptContext";
import { formatPanelPrompt } from "./formatPanelPrompt";
import {
  resolvePromptReferences,
  selectReferenceIds,
} from "./referenceSelection";
export { buildContextPackage } from "./contextPackage";
export { buildScenarioPrompt } from "./buildScenarioPrompt";
export function selectReferences(p: Project, id: string): string[] {
  return selectReferenceIds(p, id);
}
export function generationReferences(
  p: Project,
  id: string,
  mode: PromptConfig["mode"],
  referenceIds: string[],
): string[] {
  return resolvePromptReferences(
    p,
    id,
    promptConfig(p, id, { mode, referenceIds }),
  ).map((r) => r.assetId);
}
export function buildPrompt(
  p: Project,
  id: string,
  mode: PromptConfig["mode"],
  notes: string,
  referenceIds: string[],
  options: Partial<PromptConfig> = {},
): string {
  return formatPanelPrompt(
    collectPanelPromptContext(
      p,
      id,
      promptConfig(p, id, { ...options, mode, notes, referenceIds }),
    ),
  );
}
export function buildStyleTestPrompt(s: Style) {
  return `Create a sample comic illustration of a traveler discovering a small illuminated greenhouse in an abandoned city. Visual style: ${s.profile?.visualCode ?? s.description}\nNo text, no lettering, no speech bubbles. This is a style test, not a character sheet.${s.profile && !s.exampleAssetIds.length ? " No style reference image is included; this text-only test awaits visual comparison with the original artwork." : ""}`;
}
