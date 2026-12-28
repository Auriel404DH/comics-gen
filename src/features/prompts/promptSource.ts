import type { Project } from "../../shared/model";
import { panelAppearance } from "../pages/panelLayout";
import { geometrySignature } from "../pages/panelSafety";
import { frameVisualSchema } from "../../shared/frameVisualSchema";
import {
  buildPrompt,
  generationReferences,
  selectReferences,
} from "./buildPrompt";

export function promptSource(project: Project, id: string): string {
  const frame = project.frames[id],
    config = frame.prompt.config;
  const mode = config?.mode ?? "initial";
  const refs = generationReferences(
    project,
    id,
    mode,
    config?.referenceIds ??
      (frame.referenceIds.length
        ? frame.referenceIds
        : selectReferences(project, id)),
  );
  const page = project.pages.find((page) => page.frameIds.includes(id));
  const panel = page && panelAppearance(page, id);
  return JSON.stringify({
    prompt: buildPrompt(project, id, mode, config?.notes ?? "", refs, config),
    profile: project.style.profile,
    visual: frameVisualSchema.parse(frame),
    styleId: project.style.id,
    styleReferences: project.style.exampleAssetIds,
    characters: project.story.characters.filter((c) =>
      frame.characterIds.includes(c.id),
    ),
    locations: project.story.locations.filter((l) =>
      frame.locationIds.includes(l.id),
    ),
    mask: panel?.points,
    geometry: page ? geometrySignature(project, id) : undefined,
    assets: refs.map((id) => project.assets[id]),
  });
}
