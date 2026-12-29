import { z } from "zod";
import { idSchema, styleSchema } from "./scriptSchema";

const appearanceSchema = z
  .object({
    silhouette: z.string(),
    build: z.string(),
    face: z.string(),
    eyes: z.string(),
    hair: z.string(),
    clothing: z.string(),
    distinguishingFeatures: z.array(z.string()),
  })
  .strict();
const actingSchema = z
  .object({
    baseline: z.string(),
    expressions: z.string(),
    gestures: z.string(),
    speech: z.string(),
  })
  .strict();
export const characterVariantSchema = z
  .object({
    id: idSchema,
    styleId: idSchema,
    styleName: z.string().trim().min(1),
    styleGuide: z.string().optional(),
    styleVersion: z
      .object({ id: idSchema, number: z.number().int().positive() })
      .strict()
      .optional(),
    description: z.string().default(""),
    appearance: appearanceSchema.optional(),
    acting: actingSchema.optional(),
    continuityRules: z.array(z.string()).default([]),
    negativeRules: z.array(z.string()).default([]),
    referenceAssetIds: z.array(idSchema).default([]),
  })
  .strict();

export const characterSchema = z
  .object({
    id: idSchema,
    name: z.string().trim().min(1),
    description: z.string().default(""),
    origin: z
      .object({
        universe: z.string(),
        canonicalName: z.string(),
        adaptation: z.string(),
      })
      .strict()
      .optional(),
    identity: z
      .object({
        age: z.string(),
        personality: z.array(z.string()),
        motivation: z.string(),
      })
      .strict()
      .optional(),
    appearance: appearanceSchema.optional(),
    acting: actingSchema.optional(),
    accentColor: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    continuityRules: z.array(z.string()).default([]),
    negativeRules: z.array(z.string()).default([]),
    referenceAssetIds: z.array(idSchema).default([]),
    styleVariants: z.array(characterVariantSchema).max(30).optional(),
  })
  .strict()
  .superRefine((character, ctx) => {
    const variants = character.styleVariants ?? [];
    if (
      new Set(variants.map((item) => item.id)).size !== variants.length ||
      new Set(variants.map((item) => item.styleId)).size !== variants.length
    )
      ctx.addIssue({
        code: "custom",
        message: "Повторяющийся вариант или стиль персонажа",
      });
    for (const variant of variants)
      if (
        new Set(variant.referenceAssetIds).size !==
        variant.referenceAssetIds.length
      )
        ctx.addIssue({
          code: "custom",
          message: "Повторяющийся референс варианта",
        });
  });
const image = z
  .object({
    id: idSchema,
    dataUrl: z
      .string()
      .max(40_000_000)
      .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/),
  })
  .strict();
const base = {
  schemaVersion: z.literal(1),
  images: z.array(image).max(20).default([]),
};
export const resourceFileSchema = z
  .discriminatedUnion("kind", [
    z
      .object({
        ...base,
        kind: z.literal("style"),
        definition: styleSchema.strict(),
      })
      .strict(),
    z
      .object({
        ...base,
        kind: z.literal("character"),
        definition: characterSchema,
      })
      .strict(),
  ])
  .superRefine((file, ctx) => {
    const refs =
      file.kind === "style"
        ? file.definition.exampleAssetIds
        : file.definition.referenceAssetIds;
    if (new Set(refs).size !== refs.length)
      ctx.addIssue({
        code: "custom",
        message: "Повторяющийся ID используемого референса",
      });
    const ids = file.images.map((image) => image.id);
    if (
      file.kind === "style" &&
      Object.keys(file.definition.referenceNotes ?? {}).some(
        (id) => !refs.includes(id),
      )
    )
      ctx.addIssue({
        code: "custom",
        message: "Пояснение относится к отсутствующему референсу",
      });
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: "custom", message: "Повторяющийся ID референса" });
  });
export type ResourceFile = z.infer<typeof resourceFileSchema>;
export type LibraryCharacter = z.infer<typeof characterSchema>;
export type ResourceKind = ResourceFile["kind"];
export function copyResource(file: ResourceFile, id: string): ResourceFile {
  const copy = structuredClone(file);
  copy.definition.id = id;
  copy.definition.name += " copy";
  if (copy.kind === "style") {
    delete copy.definition.version;
    if (copy.definition.profile) copy.definition.profile.id = id;
  }
  return copy;
}
export type LibraryItem = {
  kind: ResourceKind;
  id: string;
  name: string;
  description: string;
  builtIn?: boolean;
};
export function newResource(kind: ResourceKind, id: string): ResourceFile {
  if (kind === "style")
    return resourceFileSchema.parse({
      schemaVersion: 1,
      kind,
      definition: {
        id,
        name: "New style",
        description: "",
        rules: {},
        negativeRules: [],
      },
    });
  return resourceFileSchema.parse({
    schemaVersion: 1,
    kind,
    definition: {
      id,
      name: "New character",
      description: "",
      origin: { universe: "", canonicalName: "", adaptation: "" },
      identity: { age: "Adult", personality: [], motivation: "" },
      appearance: {
        silhouette: "",
        build: "",
        face: "",
        eyes: "",
        hair: "",
        clothing: "",
        distinguishingFeatures: [],
      },
      acting: { baseline: "", expressions: "", gestures: "", speech: "" },
      continuityRules: [],
      negativeRules: [],
      referenceAssetIds: [],
    },
  });
}

export function requireResourceImages(
  ids: string[],
  images: ResourceFile["images"],
) {
  const available = new Map(images.map((image) => [image.id, image]));
  return ids.map((id) => {
    const image = available.get(id);
    if (!image) throw Error(`Нет изображения для референса ${id}`);
    return image;
  });
}
