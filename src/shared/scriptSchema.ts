import { z } from "zod";
import { artisticProfileSchema } from "./artisticProfileSchema";
export const idSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]+$/)
  .max(160);
export const styleRulesSchema = z
  .object({
    technique: z.string().default(""),
    linework: z.string().default(""),
    shading: z.string().default(""),
    color: z.string().default(""),
    faces: z.string().default(""),
    anatomy: z.string().default(""),
    backgrounds: z.string().default(""),
    composition: z.string().default(""),
    lettering: z.string().default(""),
    continuity: z.string().default(""),
  })
  .strict();
export const styleSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1),
  description: z.string(),
  exampleAssetIds: z.array(idSchema).default([]),
  profile: artisticProfileSchema.optional(),
  rules: styleRulesSchema.optional(),
  negativeRules: z.array(z.string()).optional(),
  version: z
    .object({ id: idSchema, number: z.number().int().positive() })
    .strict()
    .optional(),
  referenceNotes: z
    .record(
      idSchema,
      z
        .object({
          role: z
            .enum([
              "general",
              "faces",
              "linework",
              "color",
              "composition",
              "lettering",
            ])
            .default("general"),
          take: z.string().default(""),
          ignore: z.string().default(""),
          status: z
            .enum(["primary", "additional", "archived"])
            .default("additional"),
        })
        .strict(),
    )
    .optional(),
});
export const ideaSchema = z.object({
  id: idSchema,
  title: z.string().trim().min(1),
  description: z.string(),
  genre: z.string().default(""),
  setting: z.string().default(""),
  world: z.string().default(""),
});
const entity = z
  .object({
    id: idSchema,
    name: z.string().trim().min(1),
    description: z.string(),
    accentColor: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
  })
  .strict();
export const storySchema = z
  .object({
    title: z.string().trim().min(1),
    idea: z.string().default(""),
    plot: z.string().default(""),
    setting: z.string().default(""),
    details: z.string().default(""),
    characters: z.array(entity).default([]),
    locations: z.array(entity).default([]),
  })
  .strict();
export const scriptFrameSchema = z
  .object({
    id: idSchema,
    action: z.string().trim().min(1),
    composition: z.string().default(""),
    emotion: z.string().default(""),
    gaze: z.string().default(""),
    angle: z.string().default(""),
    shot: z.string().default(""),
    details: z.string().default(""),
    characterIds: z.array(idSchema).default([]),
    locationIds: z.array(idSchema).default([]),
    effects: z
      .array(
        z
          .object({
            type: z.enum([
              "reaction",
              "motion",
              "emphasis",
              "background",
              "border",
              "sfx",
            ]),
            purpose: z.string().trim().min(1),
            placement: z.string().trim().min(1),
            appearance: z.string().trim().min(1),
            intensity: z.enum(["subtle", "moderate", "strong"]),
            textId: idSchema.optional(),
          })
          .strict(),
      )
      .default([]),
    texts: z
      .array(
        z
          .object({
            id: idSchema,
            kind: z.enum(["dialogue", "thought", "caption", "sfx", "sign"]),
            text: z.string(),
            speakerId: idSchema.optional(),
          })
          .strict(),
      )
      .default([]),
  })
  .strict()
  .superRefine((frame, ctx) => {
    frame.effects.forEach((effect, index) => {
      if (
        effect.type === "sfx"
          ? !frame.texts.some(
              (text) => text.id === effect.textId && text.kind === "sfx",
            )
          : effect.textId !== undefined
      )
        ctx.addIssue({
          code: "custom",
          path: ["effects", index, "textId"],
          message:
            "Только эффект sfx ссылается на текст kind sfx в том же кадре.",
        });
    });
  });
export const scriptSchema = z
  .object({
    schemaVersion: z.literal(2),
    scenarioId: idSchema,
    story: storySchema,
    pages: z
      .array(
        z
          .object({ id: idSchema, frames: z.array(scriptFrameSchema).min(1) })
          .strict(),
      )
      .min(1),
  })
  .strict()
  .superRefine((s, ctx) => {
    const report = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    const frames = s.pages.flatMap((page) => page.frames);
    const texts = frames.flatMap((frame) => frame.texts);
    const ids = [
      ...s.story.characters,
      ...s.story.locations,
      ...s.pages,
      ...frames,
      ...texts,
    ].map((e) => e.id);
    if (new Set(ids).size !== ids.length)
      report("Повторяющийся идентификатор сценария");
    const characters = new Set(s.story.characters.map((c) => c.id)),
      locations = new Set(s.story.locations.map((c) => c.id));
    const characterRefs = [
      ...frames.flatMap((f) => f.characterIds),
      ...texts.flatMap((t) => (t.speakerId ? [t.speakerId] : [])),
    ];
    for (const id of characterRefs)
      if (!characters.has(id)) report(`Неизвестный персонаж: ${id}`);
    for (const id of frames.flatMap((f) => f.locationIds))
      if (!locations.has(id)) report(`Неизвестная локация: ${id}`);
  });
