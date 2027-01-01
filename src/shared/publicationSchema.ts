import { z } from "zod";
import { idSchema } from "./scriptSchema";

export const DEFAULT_COVER_DIRECTION =
  "White paper, lively uneven pencil lettering, one small color accent, a quiet everyday detail of the issue. Small hand-drawn irregular participant cells in the upper-left corner: familiar characters as tiny faces, new characters as colored question marks. Use exactly the selected number of cells; three is an example, never a fixed quota. Avoid a glossy poster or heroic spectacle.";
export const seriesSchema = z
  .object({
    id: idSchema,
    revision: z.number().int().nonnegative().default(0),
    name: z.string().trim().min(1).max(300),
    description: z.string().max(8000).default(""),
    coverDirection: z.string().max(8000).default(DEFAULT_COVER_DIRECTION),
    characters: z
      .array(
        z
          .object({
            id: idSchema,
            name: z.string().trim().min(1).max(300),
            firstIssue: z.number().int().min(1).max(100000),
          })
          .strict(),
      )
      .max(500)
      .refine(
        (characters) =>
          new Set(characters.map((character) => character.id)).size ===
          characters.length,
        "Повторяющийся участник серии",
      )
      .default([]),
  })
  .strict();
export const publicationSchema = z
  .object({
    series: seriesSchema.optional(),
    issueNumber: z.number().int().min(1).max(100000).default(1),
    issueTitle: z.string().max(500).default(""),
    author: z.string().max(500).default(""),
  })
  .strict();
export const coverSettingsSchema = z
  .object({
    includeReader: z.boolean().default(true),
    includeImages: z.boolean().default(true),
    includeVideo: z.boolean().default(false),
    illustration: z.string().max(8000).default(""),
    participants: z
      .array(
        z
          .object({
            id: idSchema,
            name: z.string().max(300),
            characterId: idSchema.optional(),
            seriesCharacterId: idSchema.optional(),
            recognition: z.enum(["auto", "known", "new"]).default("auto"),
            color: z
              .string()
              .regex(/^#[0-9a-f]{6}$/i)
              .default("#c98949"),
            visible: z.boolean().default(true),
            portraitAssetId: idSchema.optional(),
          })
          .strict(),
      )
      .max(30)
      .refine(
        (slots) => new Set(slots.map((slot) => slot.id)).size === slots.length,
        "Повторяющаяся ячейка обложки",
      )
      .default([]),
  })
  .strict();
export type ComicSeries = z.infer<typeof seriesSchema>;
export type Publication = z.infer<typeof publicationSchema>;
export type CoverSettings = z.infer<typeof coverSettingsSchema>;
