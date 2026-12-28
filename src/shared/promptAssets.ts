import type { Frame, Variant } from "./model";
import type { PromptRecord } from "./promptSchema";

function recordAssets(record?: PromptRecord): string[] {
  return record
    ? [
        ...record.references.map((r) => r.assetId),
        ...record.config.referenceIds,
        ...record.style.exampleAssetIds,
      ]
    : [];
}
export function variantPromptAssets(variant: Variant): string[] {
  return [
    ...recordAssets(variant.generation?.prompt),
    ...(variant.elements ?? []).map((e) => e.assetId),
  ];
}
export function framePromptAssets(frame: Frame): string[] {
  return [
    ...(frame.geometryReferenceId ? [frame.geometryReferenceId] : []),
    ...(frame.promptHistory ?? []).flatMap(recordAssets),
    ...frame.variants.flatMap(variantPromptAssets),
  ];
}
