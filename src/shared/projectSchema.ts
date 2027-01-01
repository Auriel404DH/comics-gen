import { characterSchema, solutionSchema } from "./resourceSchema";
import { characterAssetIds } from "./characterVariants";
import { z } from "zod";
import { pageLetteringSchema } from "./pageLettering";
import { publicationSchema, coverSettingsSchema } from "./publicationSchema";
import { resourceContextSchema } from "./libraryResources";
import { contextBriefSchema } from "./contextBrief";
import { regionSchema } from "./imageRegion";
export { regionSchema } from "./imageRegion";
import {
  continuityMemorySchema,
  continuityReviewSchema,
  continuitySnapshotSchema,
} from "./continuitySchema";
import {
  idSchema,
  ideaSchema,
  scriptSchema,
  storySchema,
  styleSchema,
} from "./scriptSchema";
const safePath = z
  .string()
  .refine(
    (s) =>
      !!s &&
      !/[\\:]/.test(s) &&
      !s.startsWith("/") &&
      s.split("/").every((c) => c && c !== "." && c !== ".."),
    "Небезопасный путь ресурса",
  );
export const assetSchema = z.object({
  id: idSchema,
  path: safePath,
  mime: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  previewPath: safePath.optional(),
  thumbnailPath: safePath.optional(),
  editorPath: safePath.optional(),
});
const prompt = z.object({
  resourceContext: resourceContextSchema.optional(),
  coverPlan: z.string().optional(),
  continuity: continuitySnapshotSchema.optional(),
  letteringPlan: pageLetteringSchema.optional(),
  id: idSchema,
  text: z.string(),
  createdAt: z.string(),
  assetIds: z.array(idSchema),
  kind: z.enum(["generate", "regenerate", "edit"]),
  sourceVersionId: idSchema.optional(),
  region: regionSchema.optional(),
  references: z
    .array(z.object({ assetId: idSchema, role: z.string().trim().min(1) }))
    .optional(),
});
export const visualSchema = z
  .object({
    id: idSchema,
    excluded: z.boolean().optional(),
    brief: z.string().optional(),
    visualSolutions: z.array(solutionSchema).optional(),
    letteringPlan: pageLetteringSchema.optional(),
    continuityReview: continuityReviewSchema.optional(),
    continuityTransition: z.string().max(8000).optional(),
    solutionPreferences: z
      .object({
        autoSuggest: z.boolean().default(false),
        excludedIds: z.array(idSchema).default([]),
        purpose: z.string().max(2000).default(""),
      })
      .optional(),
    versions: z.array(
      z.object({
        id: idSchema,
        assetId: idSchema,
        ...pageLetteringSchema.shape,
        createdAt: z.string(),
        styleId: idSchema.optional(),
        promptId: idSchema.optional(),
        approved: z.boolean(),
        finalState: z.string().optional(),
        endMemory: continuityMemorySchema.optional(),
        note: z.string().optional(),
        sourceVersionId: idSchema.optional(),
      }),
    ),
    activeVersionId: idSchema.optional(),
    prompts: z.array(prompt),
    pendingPromptId: idSchema.optional(),
  })
  .superRefine((visual, ctx) => {
    const report = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    const versions = new Set(visual.versions.map((v) => v.id)),
      prompts = new Set(visual.prompts.map((v) => v.id));
    if (
      versions.size !== visual.versions.length ||
      prompts.size !== visual.prompts.length
    )
      report("Повторяющаяся версия или запрос");
    if (visual.activeVersionId && !versions.has(visual.activeVersionId))
      report("Активная версия не найдена");
    if (visual.pendingPromptId && !prompts.has(visual.pendingPromptId))
      report("Запрос не найден");
    const versionSources = visual.versions.flatMap((v) =>
      v.sourceVersionId ? [v.sourceVersionId] : [],
    );
    if (versionSources.some((id) => !versions.has(id)))
      report("Исходная версия изображения не найдена");
    const promptLinks = visual.versions.flatMap((v) =>
      v.promptId ? [v.promptId] : [],
    );
    if (promptLinks.some((id) => !prompts.has(id)))
      report("Промпт версии не найден");
    if (
      visual.prompts.some(
        (q) => q.sourceVersionId && !versions.has(q.sourceVersionId),
      )
    )
      report("Исходная версия промпта не найдена");
  });
const projectDataSchema = z.object({
  schemaVersion: z.literal(2),
  contextBrief: contextBriefSchema.optional(),
  id: idSchema,
  revision: z.number().int().nonnegative(),
  story: storySchema,
  idea: ideaSchema.optional(),
  style: styleSchema,
  styleLocked: z.boolean(),
  setup: z.enum(["idea", "style", "script", "ready"]),
  script: scriptSchema.nullable(),
  references: z.record(z.string(), visualSchema),
  characterDesigns: z.record(z.string(), characterSchema).optional(),
  characterLibraryIds: z.record(idSchema, idSchema).optional(),
  pages: z.array(visualSchema),
  cover: visualSchema.optional(),
  publication: publicationSchema.optional(),
  coverSettings: coverSettingsSchema.optional(),
  assets: z.record(z.string(), assetSchema),
  globalInstructions: z.string(),
  scrollSpeed: z.number().min(20).max(1000),
  legacyBackup: z.string().optional(),
  library: z.object({
    status: z.enum(["active", "completed", "archived", "trashed"]),
    previousStatus: z.enum(["active", "completed", "archived"]).optional(),
    updatedAt: z.string().optional(),
    coverAssetId: idSchema.optional(),
  }),
});
function contextAssetIds(
  snapshot: z.infer<typeof resourceContextSchema> | undefined,
) {
  if (!snapshot) return [];
  return [
    ...snapshot.style.exampleAssetIds,
    ...Object.values(snapshot.characters).flatMap(characterAssetIds),
    ...snapshot.visualSolutions.flatMap((s) => s.referenceAssetIds),
  ];
}
function validateAssetLinks(
  p: z.infer<typeof projectDataSchema>,
  ctx: z.RefinementCtx,
) {
  const report = (message: string) => ctx.addIssue({ code: "custom", message });
  const refs = [
    ...p.style.exampleAssetIds,
    ...Object.values(p.characterDesigns ?? {}).flatMap((character) =>
      characterAssetIds(character),
    ),
  ];
  for (const [id, a] of Object.entries(p.assets))
    if (id !== a.id) report("Неверный ключ изображения");
  if (p.library.coverAssetId) refs.push(p.library.coverAssetId);
  const visuals = [
    ...p.pages,
    ...Object.values(p.references),
    ...(p.cover ? [p.cover] : []),
  ];
  if (p.cover && p.pages.some((page) => page.id === p.cover!.id))
    report("ID обложки совпадает с ID страницы истории");
  refs.push(
    ...(p.coverSettings?.participants.flatMap((slot) =>
      slot.portraitAssetId ? [slot.portraitAssetId] : [],
    ) ?? []),
  );
  refs.push(
    ...visuals.flatMap((v) => v.versions.map((version) => version.assetId)),
  );
  refs.push(...visuals.flatMap((v) => v.prompts.flatMap((q) => q.assetIds)));
  refs.push(
    ...visuals.flatMap((v) =>
      v.prompts.flatMap((q) => contextAssetIds(q.resourceContext)),
    ),
  );
  refs.push(
    ...visuals.flatMap((v) =>
      (v.visualSolutions ?? []).flatMap(
        (solution) => solution.referenceAssetIds,
      ),
    ),
  );
  refs.push(
    ...visuals.flatMap((v) =>
      v.prompts.flatMap((q) => q.references?.map((r) => r.assetId) ?? []),
    ),
  );
  for (const id of refs)
    if (!p.assets[id]) report(`Изображение ${id} не найдено`);
}

export const projectSchema = projectDataSchema.superRefine((p, ctx) => {
  const report = (message: string) => ctx.addIssue({ code: "custom", message });
  validateAssetLinks(p, ctx);
  const entities = new Set(
    [...p.story.characters, ...p.story.locations].map((e) => e.id),
  );
  for (const [id, v] of Object.entries(p.references))
    if (id !== v.id || !entities.has(id)) report("Неизвестный референс");
  for (const id of entities)
    if (!p.references[id]) report("Отсутствует референс персонажа или локации");
  for (const [id, design] of Object.entries(p.characterDesigns ?? {})) {
    if (design.id !== id || !p.story.characters.some((c) => c.id === id))
      report("Неверная связь персонажа библиотеки");
  }
  if (new Set(p.pages.map((page) => page.id)).size !== p.pages.length)
    report("Повторяющийся ID страницы");
});
