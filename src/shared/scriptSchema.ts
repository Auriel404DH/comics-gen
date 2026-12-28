import { z } from "zod";
import { artisticProfileSchema } from "./artisticProfileSchema";
import { frameVisualSchema } from "./frameVisualSchema";
const id = z
  .string()
  .regex(/^[A-Za-z0-9_-]+$/)
  .max(128);
const refIds = z.array(id);
const entity = z.object({
  id,
  name: z.string(),
  description: z.string(),
  assetIds: refIds,
});
export const textStyleSchema = z.object({
  fontId: id,
  fontSize: z.number().min(1).max(400),
  color: z.string(),
  align: z.enum(["left", "center", "right"]),
  outlineColor: z.string(),
  outlineWidth: z.number().min(0).max(30),
  background: z.string(),
  borderColor: z.string(),
  borderWidth: z.number().min(0).max(30),
});
export const styleSchema = z.object({
  profile: artisticProfileSchema.optional(),
  id,
  name: z.string(),
  description: z.string(),
  exampleAssetIds: refIds,
  letteringDefaults: z.object({
    dialogue: textStyleSchema,
    caption: textStyleSchema,
    sfx: textStyleSchema,
  }),
});
export const storySchema = z.object({
  title: z.string(),
  idea: z.string(),
  plot: z.string(),
  setting: z.string(),
  details: z.string(),
  requestedFrameRange: z
    .object({
      min: z.number().int().positive(),
      max: z.number().int().positive(),
    })
    .refine((r) => r.min <= r.max)
    .optional(),
  characters: z.array(entity),
  locations: z.array(entity),
  assetIds: refIds,
});
export const scriptTextSchema = z.object({
  id,
  kind: z.enum(["dialogue", "caption", "sfx"]),
  text: z.string(),
  speakerId: id.optional(),
});
export const scriptFrameSchema = z.object({
  ...frameVisualSchema.shape,
  id,
  action: z.string(),
  composition: z.string(),
  characterIds: refIds,
  locationIds: refIds,
  texts: z.array(scriptTextSchema),
});
export const scriptSchema = z.object({
  scenarioId: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .max(160)
    .optional(),
  schemaVersion: z.literal(1),
  comicId: id,
  baseExchangeRevision: z.number().int().nonnegative().nullable(),
  style: styleSchema,
  story: storySchema,
  pages: z
    .array(
      z.object({
        id,
        templateId: z.string().optional(),
        frames: z.array(scriptFrameSchema).min(1).max(8),
      }),
    )
    .min(1),
  variantTextOverrides: z.array(
    z.object({ frameId: id, variantId: id, textId: id, text: z.string() }),
  ),
});
