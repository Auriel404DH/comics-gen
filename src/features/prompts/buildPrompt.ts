import type { Project, Style } from "../../shared/model";
import schema from "../../../docs/formats/comic.schema.json";
export function selectReferences(p: Project, id: string): string[] {
  const f = p.frames[id],
    ranked = Object.values(p.frames)
      .filter((o) => o.id !== id)
      .map((o) => ({
        o,
        score:
          o.characterIds.filter((c) => f.characterIds.includes(c)).length * 10 +
          o.locationIds.filter((l) => f.locationIds.includes(l)).length,
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
  return [
    ...new Set([
      ...ranked.flatMap(
        ({ o }) =>
          o.variants.find((v) => v.id === o.activeVariantId)?.assetId ?? [],
      ),
      ...p.story.characters
        .filter((c) => f.characterIds.includes(c.id))
        .flatMap((c) => c.assetIds),
      ...p.story.locations
        .filter((l) => f.locationIds.includes(l.id))
        .flatMap((l) => l.assetIds),
      ...p.story.assetIds,
      ...p.style.exampleAssetIds,
    ]),
  ].filter((a) => !!p.assets[a]);
}
export function buildPrompt(
  p: Project,
  id: string,
  mode: "initial" | "refine" | "fresh",
  notes: string,
  referenceIds: string[],
): string {
  const f = p.frames[id],
    current = f.variants.find((v) => v.id === f.activeVariantId)?.assetId;
  const refs = [
    ...new Set([
      ...(mode === "refine" && current ? [current] : []),
      ...referenceIds.filter((r) => r !== current),
    ]),
  ];
  return `Create one complete comic panel. Render illustration only: no text, no speech bubbles, no captions, no sound effect lettering.\n\nSTYLE\n${p.style.description}\n\nSTORY\n${p.story.title}\nSetting: ${p.story.setting}\nPlot: ${p.story.plot}\nDetails: ${p.story.details}\n\nCHARACTERS\n${p.story.characters
    .filter((c) => f.characterIds.includes(c.id))
    .map((c) => `${c.name}: ${c.description}`)
    .join("\n")}\n\nLOCATIONS\n${p.story.locations
    .filter((l) => f.locationIds.includes(l.id))
    .map((l) => `${l.name}: ${l.description}`)
    .join(
      "\n",
    )}\n\nPANEL ${id}\nAction: ${f.action}\nComposition: ${f.composition}\nDialogue for narrative context only (do not draw): ${f.texts.map((t) => t.text).join(" / ")}\n\n${mode === "refine" ? `Refine the attached previous panel (${current ?? "not available"}), preserving successful details.` : "Generate a new image from scratch."}\nRequested changes: ${notes || "None"}\n\nREFERENCE FILES\n${refs.map((r, i) => `${i + 1}. ${r}: ${r === current ? "previous panel to refine" : p.style.exampleAssetIds.includes(r) ? "visual style reference" : "story continuity reference"}`).join("\n")}\nPreserve consistent character identity and visual style across the story.`;
}
export function buildScenarioPrompt(p: Project): string {
  return `Develop an English comic from this idea: ${p.story.idea}\n${p.story.requestedFrameRange ? `Use ${p.story.requestedFrameRange.min}-${p.story.requestedFrameRange.max} panels total.` : "Choose the total panel count to suit the story."}\nUse vertical 9:16 pages with 1 to 8 panels each. Propose title, plot, setting, characters, locations, actions, composition, dialogue, narration and sound effects.\nStyle: ${p.style.description}\nReturn a downloadable UTF-8 .comic.json file matching the schema below. Do not generate images yet. Preserve comicId ${p.id}, use baseExchangeRevision null for initial import, and copy this style object exactly: ${JSON.stringify(p.style)}. Keep stable unique IDs for pages, frames, characters, locations, text elements. No binary images or local paths. All text is editable.\nCurrent context: ${JSON.stringify(p.story)}\nJSON SCHEMA\n${JSON.stringify(schema)}`;
}
export function buildStyleTestPrompt(s: Style) {
  return `Create a sample comic illustration of a traveler discovering a small illuminated greenhouse in an abandoned city. Visual style: ${s.description}. No text, no lettering, no speech bubbles. This is a style test, not a character sheet.`;
}
