import type { ScriptDocument } from "../../shared/model";

export function scriptAssetIds(script: ScriptDocument): Set<string> {
  return new Set([
    ...script.story.assetIds,
    ...script.style.exampleAssetIds,
    ...script.story.characters.flatMap((character) => character.assetIds),
    ...script.story.locations.flatMap((location) => location.assetIds),
  ]);
}
