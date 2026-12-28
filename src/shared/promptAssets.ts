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
  return recordAssets(variant.generation?.prompt);
}
export function framePromptAssets(frame: Frame): string[] {
  return [
    ...(frame.promptHistory ?? []).flatMap(recordAssets),
    ...frame.variants.flatMap(variantPromptAssets),
  ];
}
