import type { Project, Style } from "../../shared/model";
import type { PromptConfig } from "../../shared/promptSchema";
import schema from "../../../docs/formats/comic.schema.json";
import { collectPanelPromptContext, promptConfig } from "./panelPromptContext";
import { formatPanelPrompt } from "./formatPanelPrompt";
import {
  resolvePromptReferences,
  selectReferenceIds,
} from "./referenceSelection";
export { buildContextPackage } from "./contextPackage";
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
export function buildScenarioPrompt(p: Project): string {
  return `Develop an English comic from this idea: ${p.story.idea}\n${p.story.requestedFrameRange ? `Use ${p.story.requestedFrameRange.min}-${p.story.requestedFrameRange.max} panels total.` : "Choose the total panel count to suit the story."}\nUse vertical 9:16 pages with 1 to 8 panels each. Propose title, plot, setting, characters, locations, actions, composition, dialogue, narration and sound effects.\nStyle: ${p.style.description}\nReturn a downloadable UTF-8 .comic.json file matching the schema below. Do not generate images yet. Preserve comicId ${p.id} and scenarioId ${p.exchange.scenarioId ?? `scenario-${p.id}`}, use baseExchangeRevision null for initial import, and copy this style object exactly: ${JSON.stringify(p.style)}. Keep stable unique IDs for pages, frames, characters, locations, text elements. No binary images or local paths. All text is editable.\nCurrent context: ${JSON.stringify(p.story)}\nJSON SCHEMA\n${JSON.stringify(schema)}`;
}
export function buildStyleTestPrompt(s: Style) {
  return `Create a sample comic illustration of a traveler discovering a small illuminated greenhouse in an abandoned city. Visual style: ${s.profile?.visualCode ?? s.description}\nNo text, no lettering, no speech bubbles. This is a style test, not a character sheet.${s.profile && !s.exampleAssetIds.length ? " No style reference image is included; this text-only test awaits visual comparison with the original artwork." : ""}`;
}
