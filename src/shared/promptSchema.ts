import { z } from "zod";
import { styleSchema } from "./scriptSchema";

const id = z
  .string()
  .regex(/^[A-Za-z0-9_-]+$/)
  .max(128);
export const promptReferenceSchema = z.object({
  assetId: id,
  role: z.enum([
    "style",
    "character",
    "location",
    "object",
    "continuity",
    "composition",
    "previous-variant",
    "geometry",
  ]),
  entityId: id.optional(),
  priority: z.number().finite(),
  instruction: z.string().optional(),
});
export const promptConfigSchema = z.object({
  mode: z.enum(["initial", "refine", "fresh"]),
  notes: z.string(),
  referenceIds: z.array(id),
  detail: z.enum(["compact", "balanced", "full-context"]).optional(),
  includeNames: z.boolean().optional(),
  preserve: z.string().optional(),
  references: z.array(promptReferenceSchema).optional(),
  corrections: z
    .array(z.enum(["detail", "poster", "style", "identity", "outlines"]))
    .optional(),
});
export const promptRecordSchema = z.object({
  id,
  frameId: id,
  text: z.string(),
  preparedAt: z.string().datetime(),
  sourceRevision: z.number().int(),
  config: promptConfigSchema,
  style: styleSchema,
  references: z.array(promptReferenceSchema),
  characterDescriptions: z.record(z.string(), z.string()),
  sentText: z.string().optional(),
  parentVariantId: id.optional(),
  outputKind: z.literal("full-panel"),
});
export const generationSchema = z.object({
  importedAt: z.string().datetime(),
  frameId: id,
  prompt: promptRecordSchema.optional(),
  staleAtImport: z.boolean().optional(),
});
export type PromptReference = z.infer<typeof promptReferenceSchema>;
export type PromptConfig = z.infer<typeof promptConfigSchema>;
export type PromptRecord = z.infer<typeof promptRecordSchema>;
