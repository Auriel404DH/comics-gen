import { z } from "zod";

export const artisticProfileSchema = z.object({
  id: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .max(128),
  version: z.string().regex(/^\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/),
  specification: z.string().trim().min(1),
  visualCode: z.string().trim().min(1),
  rules: z.object({
    shapeLanguage: z.string().trim().min(1),
    anatomy: z.string().trim().min(1),
    face: z.string().trim().min(1),
    eyes: z.string().trim().min(1),
    hair: z.string().trim().min(1),
    contours: z.string().trim().min(1),
    texture: z.string().trim().min(1),
    color: z.string().trim().min(1),
    lighting: z.string().trim().min(1),
    environment: z.string().trim().min(1),
    composition: z.string().trim().min(1),
    detailEconomy: z.string().trim().min(1),
  }),
  negativeRules: z.array(z.string().trim().min(1)),
  generationDefaults: z.object({
    promptMode: z.enum(["compact", "balanced", "full-context"]),
    detailLevel: z.enum(["economical", "balanced", "rich"]),
    referencePolicy: z.literal("style-only"),
  }),
  referenceRequirements: z.array(
    z.object({
      filename: z
        .string()
        .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*\.(png|jpe?g|webp)$/i),
      purpose: z.literal("style"),
      preparation: z.string().trim().min(1),
    }),
  ),
});

export type ArtisticProfile = z.infer<typeof artisticProfileSchema>;
