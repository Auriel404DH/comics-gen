import type { Project } from "../../shared/model";
import type { PromptConfig, PromptReference } from "../../shared/promptSchema";

export const referenceInstructions: Record<PromptReference["role"], string> = {
  style:
    "Visual technique only; do not copy the subject, pose, location or palette.",
  character:
    "Recognizable character appearance only; use the current action and selected artistic technique.",
  location: "Spatial identity only; use the current time, lighting and action.",
  object: "Object design only; preserve its recognizable shape.",
  continuity:
    "Continue the established state of characters and objects, not the previous framing.",
  composition:
    "Camera and spatial arrangement only; preserve the selected character identities and style.",
  "previous-variant":
    "Edit this image; preserve successful details except the requested changes.",
  geometry:
    "Visible area and crop guidance only; do not draw technical lines or labels.",
};
function inferReference(p: Project, assetId: string): PromptReference {
  if (p.assets[assetId]?.geometryFor)
    return {
      assetId,
      role: "geometry",
      priority: 10,
      instruction: referenceInstructions.geometry,
    };
  const character = p.story.characters.find((c) =>
    c.assetIds.includes(assetId),
  );
  const location = p.story.locations.find((l) => l.assetIds.includes(assetId));
  const role = p.style.exampleAssetIds.includes(assetId)
    ? "style"
    : character
      ? "character"
      : location
        ? "location"
        : "continuity";
  return {
    assetId,
    role,
    priority: role === "style" ? 100 : 60,
    ...(character && role === "character"
      ? { entityId: character.id }
      : location && role === "location"
        ? { entityId: location.id }
        : {}),
    instruction: referenceInstructions[role],
  };
}
function continuityCandidates(p: Project, id: string) {
  const order = p.pages.flatMap((page) => page.frameIds),
    index = order.indexOf(id),
    frame = p.frames[id];
  return order
    .slice(0, Math.max(0, index))
    .flatMap((key, i) => {
      const other = p.frames[key],
        variant = other.variants.find((v) => v.id === other.activeVariantId);
      if (
        !variant ||
        variant.review !== "approved" ||
        variant.excludeFromReferences
      )
        return [];
      const previous = variant.generation?.prompt;
      if (
        previous &&
        (previous.style.profile?.id ?? previous.style.id) !==
          (p.style.profile?.id ?? p.style.id)
      )
        return [];
      const characters = other.characterIds.filter((c) =>
        frame.characterIds.includes(c),
      );
      const locations = other.locationIds.filter((l) =>
        frame.locationIds.includes(l),
      );
      if (!characters.length && !locations.length) return [];
      const appearance = characters.filter(
        (id) =>
          previous?.characterDescriptions[id] ===
          p.story.characters.find((c) => c.id === id)?.description,
      ).length;
      const sameVersion =
        previous?.style.profile?.version === p.style.profile?.version ? 1 : 0;
      return [
        {
          assetId: variant.assetId,
          score:
            characters.length * 10 +
            locations.length +
            appearance * 2 +
            sameVersion +
            1 / (index - i),
        },
      ];
    })
    .sort((a, b) => b.score - a.score);
}
export function selectReferenceIds(p: Project, id: string): string[] {
  const frame = p.frames[id],
    current = frame.variants.find(
      (v) => v.id === frame.activeVariantId,
    )?.assetId;
  const excluded = new Set(
    Object.values(p.frames).flatMap((f) =>
      f.variants
        .filter(
          (v) =>
            v.excludeFromReferences ||
            v.review === "rejected" ||
            v.review === "needs-refinement",
        )
        .map((v) => v.assetId),
    ),
  );
  const candidates = [
    ...p.style.exampleAssetIds.slice(0, 2),
    ...p.story.characters
      .filter((c) => frame.characterIds.includes(c.id))
      .flatMap((c) => c.assetIds.slice(0, 1)),
    ...p.story.locations
      .filter((l) => frame.locationIds.includes(l.id))
      .flatMap((l) => l.assetIds.slice(0, 1)),
    ...p.story.assetIds.slice(0, 1),
    ...continuityCandidates(p, id)
      .filter((c) => !excluded.has(c.assetId))
      .slice(0, 1)
      .map((c) => c.assetId),
  ];
  return [...new Set(candidates)].filter(
    (id) => p.assets[id] && id !== current && !excluded.has(id),
  );
}
export function resolvePromptReferences(
  p: Project,
  id: string,
  config: PromptConfig,
): PromptReference[] {
  const frame = p.frames[id],
    current = frame.variants.find(
      (v) => v.id === frame.activeVariantId,
    )?.assetId;
  const ids = [
    ...new Set([
      ...(config.mode === "refine" && current ? [current] : []),
      ...config.referenceIds,
    ]),
  ];
  return ids
    .filter((id) => p.assets[id])
    .map((assetId): PromptReference => {
      const ref = {
        ...inferReference(p, assetId),
        ...config.references?.find((r) => r.assetId === assetId),
        assetId,
      };
      if (config.mode === "refine" && assetId === current)
        return {
          ...ref,
          role: "previous-variant",
          instruction: referenceInstructions["previous-variant"],
        };
      return ref;
    })
    .sort((a, b) => {
      if (config.mode === "refine" && a.assetId === current) return -1;
      if (config.mode === "refine" && b.assetId === current) return 1;
      return b.priority - a.priority;
    });
}
export function contextReferences(p: Project): PromptReference[] {
  const ids = [
    ...p.style.exampleAssetIds.slice(0, 2),
    ...p.story.characters.flatMap((c) => c.assetIds.slice(0, 1)),
    ...p.story.locations.flatMap((l) => l.assetIds.slice(0, 1)),
    ...p.story.assetIds.slice(0, 1),
  ];
  return [...new Set(ids)]
    .filter((id) => p.assets[id])
    .map((id) => inferReference(p, id));
}
