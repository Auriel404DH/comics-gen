import {
  resourceFileSchema,
  requireResourceImages,
  type LibraryCharacter,
  type ResourceFile,
} from "./resourceSchema";
import type { Visual } from "./model";

export function activateCharacterReferences(
  visual: Visual,
  character: LibraryCharacter,
  styleId: string,
) {
  const selected = characterForStyle(character, styleId)!;
  const variant = character.styleVariants?.find(
    (item) => item.styleId === styleId,
  );
  visual.activeVersionId = undefined;
  for (const assetId of selected.referenceAssetIds) {
    let version = visual.versions.find(
      (candidate) =>
        candidate.assetId === assetId && candidate.styleId === variant?.styleId,
    );
    if (!version) {
      version = {
        id: crypto.randomUUID(),
        assetId,
        createdAt: new Date().toISOString(),
        approved: true,
        styleId: variant?.styleId,
      };
      visual.versions.push(version);
    }
    version.approved = true;
    visual.activeVersionId = version.id;
  }
  visual.pendingPromptId = undefined;
}

export function characterAssetIds(character: LibraryCharacter): string[] {
  return [
    ...new Set([
      ...character.referenceAssetIds,
      ...(character.styleVariants ?? []).flatMap(
        (variant) => variant.referenceAssetIds,
      ),
    ]),
  ];
}
export function characterForStyle(
  character: LibraryCharacter | undefined,
  styleId: string,
) {
  if (!character) return;
  const { styleVariants, ...base } = character;
  const variant = styleVariants?.find((item) => item.styleId === styleId);
  if (!variant) return base;
  return {
    ...base,
    description: [base.description, variant.description]
      .filter(Boolean)
      .join("\n"),
    appearance: variant.appearance ?? base.appearance,
    acting: variant.acting ?? base.acting,
    continuityRules: [...base.continuityRules, ...variant.continuityRules],
    negativeRules: [...base.negativeRules, ...variant.negativeRules],
    referenceAssetIds: variant.referenceAssetIds,
  };
}
export function characterVariantFile(
  current: ResourceFile,
  variantId: string,
): ResourceFile {
  if (current.kind !== "character") throw Error("Ожидался персонаж");
  const variant = current.definition.styleVariants?.find(
    (item) => item.id === variantId,
  );
  if (!variant) throw Error("Вариант персонажа не найден");
  const definition = { ...current.definition, styleVariants: [variant] };
  const ids = new Set(characterAssetIds(definition));
  return resourceFileSchema.parse({
    ...current,
    definition,
    images: current.images.filter((image) => ids.has(image.id)),
  });
}
export function mergeCharacterVariant(
  current: ResourceFile,
  variantId: string,
  raw: unknown,
): ResourceFile {
  const incoming = resourceFileSchema.parse(raw);
  if (
    current.kind !== "character" ||
    incoming.kind !== "character" ||
    incoming.definition.id !== current.definition.id
  )
    throw Error("В JSON должен быть тот же персонаж и его ID");
  const previous = current.definition.styleVariants?.find(
    (item) => item.id === variantId,
  );
  const variant = incoming.definition.styleVariants?.find(
    (item) => item.id === variantId,
  );
  if (!previous || !variant || previous.styleId !== variant.styleId)
    throw Error("В JSON должен быть выбранный вариант с тем же styleId");
  const images = new Map(current.images.map((image) => [image.id, image]));
  const allowed = new Set(variant.referenceAssetIds);
  for (const image of incoming.images) {
    if (!allowed.has(image.id)) continue;
    // Shared images are immutable: replacing one would alter another style's reference too.
    const shared =
      current.definition.referenceAssetIds.includes(image.id) ||
      current.definition.styleVariants?.some(
        (item) =>
          item.id !== variantId && item.referenceAssetIds.includes(image.id),
      );
    if (shared && images.get(image.id)?.dataUrl !== image.dataUrl)
      throw Error(
        "Для замены общего референса добавь новое изображение с новым ID",
      );
    images.set(image.id, image);
  }
  const definition = {
    ...current.definition,
    styleVariants: current.definition.styleVariants!.map((item) =>
      item.id === variantId ? variant : item,
    ),
  };
  const selected = requireResourceImages(characterAssetIds(definition), [
    ...images.values(),
  ]);
  return resourceFileSchema.parse({ ...current, definition, images: selected });
}
