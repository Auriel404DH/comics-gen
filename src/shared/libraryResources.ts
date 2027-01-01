import { z } from "zod";
import {
  idSchema,
  styleSchema,
  storySchema,
  scriptSchema,
} from "./scriptSchema";
import {
  characterSchema,
  solutionSchema,
  resourceFileSchema,
  type ResourceFile,
} from "./resourceSchema";
import type { Project } from "./model";

export const resourceContextSchema = z.object({
  style: styleSchema,
  characters: z.record(idSchema, characterSchema),
  characterLibraryIds: z.record(idSchema, idSchema),
  visualSolutions: z.array(solutionSchema),
  globalInstructions: z.string(),
  story: storySchema,
  script: scriptSchema.nullable(),
});
export const resourceTargetSchema = z.object({
  kind: z.enum(["style", "character", "solution"]),
  id: idSchema,
  visualId: idSchema.optional(),
  sourceId: idSchema,
});
export type ResourceTarget = z.infer<typeof resourceTargetSchema>;
export type ResourceComparison = {
  target: ResourceTarget;
  current: ResourceFile;
  latest?: ResourceFile;
  fields: string[];
  currentSignature: string;
  librarySignature?: string;
  revision: number;
  missing?: boolean;
};
export const resourceUpdateSchema = z.object({
  target: resourceTargetSchema,
  fields: z.array(z.string().min(1)).max(30),
  currentSignature: z.string(),
  librarySignature: z.string(),
  revision: z.number().int().nonnegative(),
});
export type ResourceUpdate = z.infer<typeof resourceUpdateSchema>;
export function resourceFieldValue(file: ResourceFile, field: string): unknown {
  if (file.kind === "style" && field === "references")
    return {
      exampleAssetIds: file.definition.exampleAssetIds,
      referenceNotes: file.definition.referenceNotes,
    };
  return file.definition[field as keyof typeof file.definition];
}
export function projectResourceTargets(p: Project): ResourceTarget[] {
  return [
    { kind: "style", id: p.style.id, sourceId: p.style.id } as ResourceTarget,
    ...Object.keys(p.characterDesigns ?? {}).map((id): ResourceTarget => ({
      kind: "character",
      id,
      sourceId: p.characterLibraryIds?.[id] ?? id,
    })),
    ...[...p.pages, ...(p.cover ? [p.cover] : [])].flatMap((visual) =>
      (visual.visualSolutions ?? []).map((s): ResourceTarget => ({
        kind: "solution",
        id: s.id,
        sourceId: s.id,
        visualId: visual.id,
      })),
    ),
  ];
}
export function projectResource(
  p: Project,
  target: ResourceTarget,
): ResourceFile {
  let definition: unknown;
  if (target.kind === "style" && target.id === p.style.id) definition = p.style;
  if (target.kind === "character") definition = p.characterDesigns?.[target.id];
  if (target.kind === "solution")
    definition = [...p.pages, ...(p.cover ? [p.cover] : [])]
      .find((v) => v.id === target.visualId)
      ?.visualSolutions?.find((s) => s.id === target.id);
  if (!definition) throw Error("Ресурс комикса не найден");
  // Images are attached by the main process from immutable project assets.
  return resourceFileSchema.parse({
    schemaVersion: 1,
    kind: target.kind,
    definition,
    images: [],
  });
}
