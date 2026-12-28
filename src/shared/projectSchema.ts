import { z } from "zod";
import { loopSchema } from "./loopSchema";
import {
  panelPathSchema,
  borderSchema,
  cropSchema,
  cropBasisSchema,
  elementSchema,
} from "./panelEngineSchema";
import {
  generationSchema,
  promptConfigSchema,
  promptRecordSchema,
} from "./promptSchema";
import { framePromptAssets, variantPromptAssets } from "./promptAssets";
import {
  styleSchema,
  storySchema,
  scriptFrameSchema,
  textStyleSchema,
  scriptSchema,
} from "./scriptSchema";
const id = z.string().regex(/^[A-Za-z0-9_-]+$/);
const number = z.number().finite();
const rect = z.object({
  x: number,
  y: number,
  width: number.positive(),
  height: number.positive(),
});
const lettering = z.object({
  clipToPanel: z.boolean().optional(),
  id,
  sourceTextId: id.optional(),
  kind: z.enum(["dialogue", "caption", "sfx"]),
  text: z.string(),
  rect,
  tail: z.object({ x: number, y: number }).optional(),
  style: textStyleSchema,
});
export const variantSchema = z.object({
  cropBasis: cropBasisSchema.optional(),
  cropHistory: z
    .array(z.object({ crop: cropSchema, basis: cropBasisSchema.optional() }))
    .max(20)
    .optional(),
  elements: z.array(elementSchema).max(32).optional(),
  review: z
    .enum(["imported", "approved", "rejected", "needs-refinement"])
    .optional(),
  excludeFromReferences: z.boolean().optional(),
  generation: generationSchema.optional(),
  id,
  assetId: id,
  crop: z.object({
    scale: number.min(1).max(20),
    offsetX: number,
    offsetY: number,
  }),
  lettering: z.array(lettering),
});
export const frameSchema = scriptFrameSchema.extend({
  loop: loopSchema.optional(),
  geometryReferenceId: id.optional(),
  promptHistory: z.array(promptRecordSchema).optional(),
  variants: z.array(variantSchema),
  activeVariantId: id.optional(),
  prompt: z.object({
    recordId: id.optional(),
    text: z.string(),
    sourceRevision: number,
    manuallyEdited: z.boolean(),
    config: promptConfigSchema.optional(),
  }),
  referenceIds: z.array(id),
});
export const panelLayoutSchema = rect
  .extend({
    role: z.enum(["base", "inset", "overlay"]).optional(),
    shape: z.enum(["rectangle", "ellipse", "slant", "polygon", "path"]),
    path: panelPathSchema.optional(),
    border: borderSchema.optional(),
    safeInset: number.min(0).max(0.4).optional(),
    points: z
      .array(z.object({ x: number.min(0).max(1), y: number.min(0).max(1) }))
      .min(3)
      .max(16)
      .optional(),
    borderWidth: number.min(0).max(40),
    borderColor: z.string(),
    zIndex: number.int(),
  })
  .refine(
    (p) => p.shape !== "path" || !!p.path,
    "Для кривой панели нужен замкнутый контур",
  )
  .refine(
    (r) =>
      r.x >= 0 &&
      r.y >= 0 &&
      r.x + r.width <= 1080.01 &&
      r.y + r.height <= 1920.01,
    "Кадр выходит за страницу",
  );
export const layoutPresetSchema = z.object({
  id,
  name: z.string().trim().min(1).max(100),
  panels: z.array(panelLayoutSchema).min(1).max(8),
  background: z.string(),
  margin: number.min(0).max(200),
  gutter: number.min(0).max(100),
});
export const pageSchema = z.object({
  lockedFrameIds: z.array(id).max(8).optional(),
  layoutHistory: z
    .array(
      layoutPresetSchema
        .extend({
          frameIds: z.array(id).max(8),
          seed: number.int().nonnegative().optional(),
        })
        .refine(
          (s) =>
            s.frameIds.length === s.panels.length &&
            new Set(s.frameIds).size === s.frameIds.length,
          "Состав кадров не совпадает с сохранённой разметкой",
        ),
    )
    .max(20)
    .optional(),
  layoutNeedsAdaptation: z.boolean().optional(),
  panelLayouts: z.record(z.string(), panelLayoutSchema).optional(),
  layoutGeneration: z
    .object({ seed: number.int().nonnegative(), name: z.string() })
    .optional(),
  id,
  templateId: z.string(),
  frameIds: z.array(id).max(8),
  background: z.string(),
  margin: number.min(0).max(200),
  gutter: number.min(0).max(100),
});
const safePath = z
  .string()
  .refine(
    (s) =>
      !!s &&
      !s.includes("\\") &&
      !s.includes(":") &&
      !s.startsWith("/") &&
      s.split("/").every((c) => c !== "." && c !== ".." && c !== ""),
    "Небезопасный путь ресурса",
  );
export const assetSchema = z.object({
  geometryFor: z
    .object({ frameId: id, signature: z.string().max(100000) })
    .optional(),
  id,
  path: safePath,
  mime: z.string(),
  width: number.positive(),
  height: number.positive(),
  previewPath: safePath.optional(),
  thumbnailPath: safePath.optional(),
  editorPath: safePath.optional(),
});
export const projectSchema = z
  .object({
    layoutPresets: z.array(layoutPresetSchema).optional(),
    library: z
      .object({
        status: z.enum(["active", "completed", "archived", "trashed"]),
        previousStatus: z.enum(["active", "completed", "archived"]).optional(),
        updatedAt: z.string().optional(),
        coverAssetId: id.optional(),
      })
      .optional(),
    schemaVersion: z.literal(1),
    id,
    revision: number.int().nonnegative(),
    story: storySchema,
    style: styleSchema,
    styleLocked: z.boolean(),
    pages: z.array(pageSchema),
    frames: z.record(z.string(), frameSchema),
    assets: z.record(z.string(), assetSchema),
    trash: z.array(
      z.object({
        id,
        kind: z.enum(["page", "frame", "variant"]),
        deletedAt: z.string(),
        parentId: id.optional(),
        index: number.int().nonnegative(),
        page: pageSchema.optional(),
        frames: z.array(frameSchema).optional(),
        frame: frameSchema.optional(),
        variant: variantSchema.optional(),
      }),
    ),
    exchange: z.object({
      scenarioId: z
        .string()
        .regex(/^[A-Za-z0-9_-]+$/)
        .max(160)
        .optional(),
      sourceComicId: z.string().optional(),
      revision: number.int().nonnegative(),
      lastAccepted: scriptSchema.nullable(),
      lastExported: scriptSchema.nullable(),
    }),
  })
  .superRefine((p, ctx) => {
    const report = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    const refs = [
      ...p.story.assetIds,
      ...p.style.exampleAssetIds,
      ...p.story.characters.flatMap((c) => c.assetIds),
      ...p.story.locations.flatMap((l) => l.assetIds),
    ];
    const used = new Set<string>();
    for (const page of p.pages)
      for (const id of page.frameIds) {
        if (!p.frames[id]) report(`Кадр ${id} не найден`);
        if (used.has(id)) report(`Кадр ${id} указан дважды`);
        used.add(id);
      }
    const checkFrame = (f: (typeof p.frames)[string]) => {
      if (
        f.activeVariantId &&
        !f.variants.some((v) => v.id === f.activeVariantId)
      )
        report("Активный вариант не найден");
      for (const v of f.variants) {
        refs.push(v.assetId);
        if (
          v.generation &&
          (v.generation.frameId !== f.id ||
            (v.generation.prompt && v.generation.prompt.frameId !== f.id))
        )
          report("История генерации принадлежит другому кадру");
      }
      for (const record of f.promptHistory ?? [])
        if (record.frameId !== f.id)
          report("История запроса принадлежит другому кадру");
      if (
        f.prompt.recordId &&
        !f.promptHistory?.some((r) => r.id === f.prompt.recordId)
      )
        report("Подготовленный запрос не найден в истории");
      refs.push(...framePromptAssets(f));
      refs.push(...f.referenceIds);
    };
    for (const [id, f] of Object.entries(p.frames)) {
      if (id !== f.id) report("Идентификатор кадра не совпадает с ключом");
      checkFrame(f);
      if (!used.has(id)) report(`Кадр ${id} не привязан к странице`);
      const characters = new Set(p.story.characters.map((c) => c.id)),
        locations = new Set(p.story.locations.map((l) => l.id));
      for (const id of f.characterIds)
        if (!characters.has(id)) report(`Неизвестный персонаж ${id}`);
      for (const id of f.locationIds)
        if (!locations.has(id)) report(`Неизвестная локация ${id}`);
      for (const t of f.texts)
        if (t.speakerId && !characters.has(t.speakerId))
          report(`Неизвестный говорящий ${t.speakerId}`);
    }
    for (const t of p.trash) {
      if (t.frame) checkFrame(t.frame);
      for (const f of t.frames ?? []) checkFrame(f);
      if (t.variant)
        refs.push(t.variant.assetId, ...variantPromptAssets(t.variant));
    }
    for (const id of refs)
      if (!p.assets[id]) report(`Изображение ${id} не найдено`);
  });
