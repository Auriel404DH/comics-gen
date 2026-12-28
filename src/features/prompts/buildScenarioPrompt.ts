import type { Project } from "../../shared/model";
import schema from "../../../docs/formats/comic.schema.json";
import { exportScript } from "../script/exportScript";

export function buildScenarioPrompt(p: Project): string {
  const updating =
    p.styleLocked || p.exchange.lastAccepted || p.exchange.lastExported;
  const current = p.pages.some((page) => page.frameIds.length)
    ? exportScript(p)
    : undefined;
  const identity =
    current?.scenarioId ??
    p.exchange.scenarioId ??
    p.exchange.lastAccepted?.scenarioId ??
    `scenario-${p.id}`;
  return [
    "Develop an English comic, not a film storyboard. Plan readable visual storytelling with distinct panel functions and natural transitions.",
    `Idea: ${p.story.idea}`,
    p.story.requestedFrameRange
      ? `Use ${p.story.requestedFrameRange.min}-${p.story.requestedFrameRange.max} panels total.`
      : "Choose the total panel count to suit the story.",
    "Use vertical 9:16 pages with 1 to 8 panels each. Vary views meaningfully, preserve spatial continuity and use only necessary surroundings. Characters act within the scene; avoid poster poses or looks at the viewer unless the story explicitly needs them.",
    "Do not turn every sentence or minor movement into a panel. Use visual ellipsis, reactions instead of directly showing events, object details, empty locations, partially visible characters and transitions through changed states when useful. Keep the sequence understandable.",
    "Keep action, observation and artistic technique separate. action describes physical action: who does what. composition describes how the reader observes it: framing, viewpoint, visible subjects, cropping and negative space. Neither field is a substitute for style instructions.",
    "Example: action = A woman adjusts the lantern handle while walking. composition = Close side view, only her hand, coat and lantern visible; cropped forest background.",
    "Provide title, plot, setting, relevant characters and locations. Keep dialogue, narration and sound effects in texts, never inside image descriptions. Lettering is a separate editable layer; images contain no baked-in text, bubbles or panel borders.",
    "Optional visual characteristics belong directly on each frame. narrativeImportance and emotionalIntensity: low, medium or high. pacing: slow, steady or fast. shotType and cameraAngle: concrete short visual descriptions. preferredAspectRatio: positive width / height number, a layout preference rather than a replacement for existing panel geometry.",
    "panelRole: establishing, action, reaction, detail, dialogue, transition, reveal, atmospheric or parallel-action. insetSuitability and overlapSuitability: booleans indicating whether the story supports an inset or overlapping panel. Use these characteristics deliberately; omit unknown values rather than inventing precise emotional analysis. Do not prescribe page coordinates, masks or new layout algorithms.",
    `Preserve schemaVersion 1, comicId ${p.id}, scenarioId ${identity}, and baseExchangeRevision ${updating ? p.exchange.revision : "null"}. Keep stable unique IDs for existing pages, frames, characters, locations and text elements; assign new unique IDs only to new objects. Reordering does not change IDs.`,
    `Copy this style object exactly; do not transfer the appearance of sample style characters into this story: ${JSON.stringify(p.style)}.`,
    "Preserve variantTextOverrides separately from canonical dialogue. Existing image variants remain in the editor; do not invent binary images, asset IDs or local paths.",
    `Current story context: ${JSON.stringify(p.story)}`,
    current
      ? `Current editable scenario (preserve unchanged IDs and fields): ${JSON.stringify(current)}`
      : "Create the initial scenario from the context above.",
    "Return a downloadable UTF-8 .comic.json file matching the JSON schema below. Do not generate images yet. If an attachment is unavailable, return the JSON so it can be saved manually.",
    `JSON SCHEMA\n${JSON.stringify(schema)}`,
  ].join("\n\n");
}
