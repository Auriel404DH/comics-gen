import { z } from "zod";
import { idSchema } from "./scriptSchema";

export const continuityCategories = {
  clothing: "Одежда и её слои",
  objects: "Предметы и руки",
  position: "Положение",
  gaze: "Взгляд",
  emotion: "Эмоция",
  action: "Действие и его фаза",
  location: "Локация",
  other: "Другое",
};
export const continuityFactSchema = z
  .object({
    id: idSchema,
    subject: z.string().max(300).default(""),
    characterId: idSchema.optional(),
    category: z.enum([
      "clothing",
      "objects",
      "position",
      "gaze",
      "emotion",
      "action",
      "location",
      "other",
    ]),
    text: z.string().max(4000),
    certainty: z.enum(["confirmed", "assumed"]).default("assumed"),
  })
  .strict();
export const continuityMemorySchema = z
  .object({
    facts: z
      .array(continuityFactSchema)
      .max(60)
      .refine(
        (facts) => new Set(facts.map((fact) => fact.id)).size === facts.length,
        "Повторяющийся ID наблюдения",
      )
      .default([]),
    notes: z.string().max(8000).default(""),
  })
  .strict();
export const continuitySourceSchema = z.object({
  pageId: idSchema,
  versionId: idSchema.optional(),
  assetId: idSchema.optional(),
  approved: z.boolean(),
  finalState: z.string(),
  imageState: z.string(),
  memory: continuityMemorySchema,
});
export const continuityReviewSchema = z.object({
  source: continuitySourceSchema.nullable(),
  plan: z.string(),
  targetVersionId: idSchema.optional(),
  targetImageState: z.string(),
  reviewedAt: z.string(),
});
export const continuitySnapshotSchema = z.object({
  source: continuitySourceSchema.nullable(),
  plan: z.string(),
  transition: z.string(),
  reviewed: z.boolean(),
  reviewedAt: z.string().optional(),
  warnings: z.array(z.string()),
});
export type ContinuityFact = z.infer<typeof continuityFactSchema>;
export type ContinuityMemory = z.infer<typeof continuityMemorySchema>;
export type ContinuitySource = z.infer<typeof continuitySourceSchema>;
export type ContinuityReview = z.infer<typeof continuityReviewSchema>;
export type ContinuitySnapshot = z.infer<typeof continuitySnapshotSchema>;
