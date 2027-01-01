import type { z } from "zod";
import type { assetSchema, projectSchema, visualSchema } from "./projectSchema";
import type { ideaSchema, scriptSchema, styleSchema } from "./scriptSchema";
export type Asset = z.infer<typeof assetSchema>;
export type Style = z.infer<typeof styleSchema>;
export type Idea = z.infer<typeof ideaSchema>;
export type ScriptDocument = z.infer<typeof scriptSchema>;
export type Visual = z.infer<typeof visualSchema>;
export type Project = z.infer<typeof projectSchema>;
export const uid = () => globalThis.crypto.randomUUID();
export const GLOBAL_ART_RULES =
  "Create narrative comic pages, not standalone paintings. Preserve event order, reading order, exact dialogue and story-critical details. Use varied, story-motivated viewpoints, depth, natural actions and occasional partial figures. Ordinary shots are welcome when useful; avoid repetitive side views, posed characters, heroic angles, cinematic spectacle, dramatic lighting, artificial blur and poster compositions. Keep only story-relevant detail and the chosen style's distinctive marks. Simplified backgrounds, silhouettes, rough lines and large flat masses are welcome. Compose a cohesive page without arbitrary empty holes. Preserve character geometry, faces, proportions, clothing and technique. Do not drift into realism, anime or 3D unless required by the selected style. Render only text supplied in the script; never invent dialogue, captions or sound effects.";
export function defaultStyle(): Style {
  return {
    id: uid(),
    name: "Ink Comic",
    description:
      "Expressive ink comic illustration, bold outlines, limited matte palette.",
    exampleAssetIds: [],
  };
}
export function emptyVisual(id: string): Visual {
  return { id, versions: [], prompts: [] };
}
export function createProject(): Project {
  return {
    schemaVersion: 2,
    id: uid(),
    revision: 0,
    story: {
      title: "Untitled comic",
      idea: "",
      plot: "",
      setting: "",
      details: "",
      characters: [],
      locations: [],
    },
    style: defaultStyle(),
    styleLocked: false,
    setup: "idea",
    script: null,
    references: {},
    pages: [],
    assets: {},
    globalInstructions: GLOBAL_ART_RULES,
    scrollSpeed: 120,
    library: { status: "active" },
  };
}
export function activeVersion(visual: Visual) {
  return visual.versions.find((v) => v.id === visual.activeVersionId);
}
export function approvedVersion(visual: Visual) {
  return (
    visual.versions.find(
      (version) => version.id === visual.activeVersionId && version.approved,
    ) ?? visual.versions.filter((version) => version.approved).at(-1)
  );
}
