import { z } from "zod";
import { createProject, emptyVisual } from "./model";
import { projectSchema, assetSchema } from "./projectSchema";
import { idSchema, scriptSchema, styleSchema } from "./scriptSchema";
import { contextBriefSchema } from "./contextBrief";
const entity = z.object({
  id: idSchema,
  name: z.string(),
  description: z.string(),
  assetIds: z.array(idSchema).default([]),
});
const legacySchema = z.object({
  schemaVersion: z.literal(1),
  id: idSchema,
  revision: z.number().int().nonnegative(),
  story: z.object({
    title: z.string(),
    idea: z.string(),
    plot: z.string(),
    setting: z.string(),
    details: z.string(),
    characters: z.array(entity),
    locations: z.array(entity),
  }),
  style: styleSchema,
  styleLocked: z.boolean(),
  assets: z.record(z.string(), assetSchema),
  pages: z.array(z.object({ id: idSchema, frameIds: z.array(idSchema) })),
  frames: z.record(
    z.string(),
    z.object({
      id: idSchema,
      action: z.string(),
      composition: z.string(),
      characterIds: z.array(idSchema),
      locationIds: z.array(idSchema),
      texts: z.array(
        z.object({
          id: idSchema,
          kind: z.enum(["dialogue", "caption", "sfx"]),
          text: z.string(),
          speakerId: idSchema.optional(),
        }),
      ),
    }),
  ),
  exchange: z.object({
    scenarioId: idSchema.optional(),
    sourceComicId: idSchema.optional(),
  }),
  library: projectSchema.shape.library.optional(),
});
export function migrateProject(raw: unknown) {
  if ((raw as { schemaVersion?: unknown })?.schemaVersion !== 1) {
    const project = projectSchema.parse(raw);
    const previous = z
      .object({
        chat: z.object({ brief: contextBriefSchema.optional() }).optional(),
      })
      .parse(raw);
    project.contextBrief ??= previous.chat?.brief;
    return projectSchema.parse(project);
  }
  const old = legacySchema.parse(raw),
    p = createProject();
  p.id = old.id;
  p.revision = old.revision;
  p.style = old.style;
  p.styleLocked = old.styleLocked;
  p.assets = old.assets;
  p.library = old.library ?? { status: "active" };
  const clean = (e: z.infer<typeof entity>) => ({
    id: e.id,
    name: e.name,
    description: e.description,
  });
  p.story = {
    ...old.story,
    characters: old.story.characters.map(clean),
    locations: old.story.locations.map(clean),
  };
  p.idea = {
    id: `idea-${old.id}`,
    title: old.story.title,
    description: old.story.idea,
    genre: "",
    setting: old.story.setting,
    world: old.story.details,
  };
  for (const e of [...old.story.characters, ...old.story.locations]) {
    const visual = emptyVisual(e.id);
    visual.versions = e.assetIds
      .filter((id) => !!old.assets[id])
      .map((id) => ({
        id: `legacy-${id}`,
        assetId: id,
        createdAt: "1970-01-01T00:00:00.000Z",
        approved: false,
      }));
    visual.activeVersionId = visual.versions[0]?.id;
    p.references[e.id] = visual;
  }
  const narrativePages = old.pages.filter((page) => page.frameIds.length);
  if (narrativePages.length) {
    p.script = scriptSchema.parse({
      schemaVersion: 2,
      scenarioId:
        old.exchange.scenarioId ?? old.exchange.sourceComicId ?? old.id,
      story: p.story,
      pages: narrativePages.map((page) => ({
        id: page.id,
        frames: page.frameIds.map((id) => {
          const frame = old.frames[id];
          if (!frame) throw Error(`Не найден старый кадр ${id}`);
          return frame;
        }),
      })),
    });
    p.pages = p.script.pages.map((page) => emptyVisual(page.id));
  }
  p.setup = p.script ? "ready" : "idea";
  p.legacyBackup = "manifest.v1.json";
  return projectSchema.parse(p);
}
