import artDirection from "../../../resources/prompts/art-direction.txt?raw";
import type { Project } from "../../shared/model";
import type { PromptConfig } from "../../shared/promptSchema";
import { contextReferences } from "./referenceSelection";
import { formatReferences } from "./formatPanelPrompt";
import { collectPanelPromptContext } from "./panelPromptContext";

export function buildArtDirectionPrompt(): string {
  return artDirection.trim();
}
export function buildContextPackage(p: Project): string {
  const profile = p.style.profile;
  return [
    artDirection.trim(),
    `ARTISTIC PROFILE\n${p.style.name}${profile ? ` v${profile.version}` : ""}\n${profile?.specification ?? p.style.description}`,
    profile?.visualCode,
    profile?.negativeRules.join("\n"),
    `STORY\n${[p.story.title, p.story.setting, p.story.plot, p.story.details].filter(Boolean).join("\n")}`,
    ...p.story.characters.map(
      (c) => `CHARACTER ${c.id} — ${c.name}\n${c.description}`,
    ),
    ...p.story.locations.map(
      (l) => `LOCATION ${l.id} — ${l.name}\n${l.description}`,
    ),
    formatReferences(contextReferences(p)),
    "Attach only the actual reference files listed in the package. Text descriptions and filenames do not constitute attached images.",
  ]
    .filter(Boolean)
    .join("\n\n");
}
export function buildVisualPreparationPrompt(
  p: Project,
  id: string,
  config: PromptConfig,
): string {
  return `Prepare one concrete English visual prompt from the structured panel below. Do not generate an image yet. Prefer about 65 words for a simple scene, but preserve important traits, action and personal notes. Do not add lettering, balloons, borders or unrelated scenery. Return only the visual prompt.\n\n${JSON.stringify(collectPanelPromptContext(p, id, config), null, 2)}`;
}
