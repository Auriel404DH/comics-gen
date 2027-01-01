import { z } from "zod";
import { idSchema } from "./scriptSchema";
import { pageLetteringSchema } from "./pageLettering";

const entity = z.object({
  key: z.string().min(1),
  id: z.string().min(1),
  data: z.unknown(),
  imageKeys: z.array(z.string()).default([]),
});
const entries = z.array(entity);
export const contextAttachmentSchema = z.object({
  key: z.string().min(1),
  assetId: idSchema,
  source: z.enum(["project", "solution"]),
  solutionId: idSchema.optional(),
  filename: z.string().regex(/^images\/[A-Za-z0-9_-]+\.png$/),
  roles: z.array(z.string()).min(1),
  lettering: pageLetteringSchema.optional(),
});
export const projectContextSchema = z
  .object({
    manifest: z.object({
      format: z.literal("comic-studio-context"),
      formatVersion: z.literal(1),
      exportId: idSchema,
      projectId: idSchema,
      sourceRevision: z.number().int().nonnegative(),
      createdAt: z.string(),
      mode: z.enum(["full", "update"]),
      baseExportId: idSchema.optional(),
    }),
    instructions: z.string(),
    sections: z.object({
      project: entries,
      story: entries,
      script: entries,
      style: entries,
      characters: entries,
      locations: entries,
      continuity: entries,
      visualLibrary: entries,
      pages: entries,
      effects: entries,
    }),
    attachments: z.array(contextAttachmentSchema),
    responseFormats: z.record(z.string(), z.unknown()),
    deletedEntityKeys: z.array(z.string()).default([]),
    deletedImageKeys: z.array(z.string()).default([]),
    warnings: z.array(z.string()),
  })
  .superRefine((context, ctx) => {
    const report = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    const entities = Object.values(context.sections).flat();
    for (const [label, values] of [
      ["сущности", entities.map((entry) => entry.key)],
      ["изображения", context.attachments.map((entry) => entry.key)],
      ["имена файлов", context.attachments.map((entry) => entry.filename)],
    ] as const)
      if (new Set(values).size !== values.length)
        report(`Повторяются ${label}`);
    if (context.manifest.mode === "update" && !context.manifest.baseExportId)
      report("У обновления отсутствует основа");
    if (context.manifest.mode === "full") {
      const images = new Set(context.attachments.map((entry) => entry.key));
      for (const entry of entities)
        if (entry.imageKeys.some((key) => !images.has(key)))
          report(`Отсутствует изображение ${entry.key}`);
    }
  });
export type ProjectContext = z.infer<typeof projectContextSchema>;
export type ContextAttachment = z.infer<typeof contextAttachmentSchema>;
export type ContextEntity = ProjectContext["sections"]["project"][number];
export const contextSnapshotSchema = z.object({
  exportId: idSchema,
  projectId: idSchema,
  formatVersion: z.literal(1),
  entities: z.record(z.string(), z.string()),
  images: z.record(z.string(), z.string()),
});
export type ContextSnapshot = z.infer<typeof contextSnapshotSchema>;
