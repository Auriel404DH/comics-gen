import { uid, approvedVersion, type Project, type Visual } from "./model";
import { continuitySnapshot } from "./continuity";
import { activeStyleExamples } from "./styleEvolution";
import { characterForStyle } from "./characterVariants";
import { pageLetteringSchema } from "./pageLettering";
import { publicationInfo, coverOptions } from "./publication";
import {
  CONTEXT_INSTRUCTIONS,
  PAGE_COMPOSITION_PROTOCOL,
} from "./contextProtocol";
import {
  projectContextSchema,
  type ProjectContext,
  type ContextEntity,
  type ContextAttachment,
} from "./contextSchema";
import type { VisualSolution } from "./resourceSchema";

export type ContextSources = { solutions: VisualSolution[] };
type Section = keyof ProjectContext["sections"];

type AddImage = (
  assetId: string,
  role: string,
  solutionId?: string,
  version?: Visual["versions"][number],
) => string;
type AddEntity = (
  section: Section,
  id: string,
  data: unknown,
  imageKeys?: string[],
) => void;

function imageCollector(p: Project) {
  const attachments: ContextAttachment[] = [];
  const addImage: AddImage = (
    assetId: string,
    role: string,
    solutionId?: string,
    version?: Visual["versions"][number],
  ) => {
    if (!solutionId && !p.assets[assetId])
      throw Error(`Изображение ${assetId} не найдено`);
    const key = `${solutionId ? `solution:${solutionId}` : "project"}:${assetId}${version ? `:version:${version.id}` : ""}`;
    const existing = attachments.find((entry) => entry.key === key);
    if (existing) {
      if (!existing.roles.includes(role)) existing.roles.push(role);
      return key;
    }
    attachments.push({
      key,
      assetId,
      source: solutionId ? "solution" : "project",
      solutionId,
      filename: `images/image-${attachments.length + 1}.png`,
      roles: [role],
      lettering: version ? pageLetteringSchema.parse(version) : undefined,
    });
    return key;
  };
  return { attachments, image: addImage };
}

function addCharacters(
  p: Project,
  add: AddEntity,
  image: AddImage,
  warnings: string[],
) {
  for (const character of p.story.characters) {
    const design = characterForStyle(
      p.characterDesigns?.[character.id],
      p.style.id,
    );
    const ref = p.references[character.id];
    const approved = ref && approvedVersion(ref);
    const hasVariants =
      !!p.characterDesigns?.[character.id]?.styleVariants?.length;
    const currentStyle =
      approved &&
      (approved.styleId ? approved.styleId === p.style.id : !hasVariants);
    const version = currentStyle ? approved : undefined;
    const ids = [
      ...(design?.referenceAssetIds ?? []),
      ...(version ? [version.assetId] : []),
    ];
    add(
      "characters",
      character.id,
      { ...character, design, approvedVersion: version },
      ids.map((id) => image(id, `Персонаж ${character.name}`)),
    );
    if (!ids.length)
      warnings.push(`Нет актуального модель-листа: ${character.name}`);
  }
}

function addLocations(
  p: Project,
  add: AddEntity,
  image: AddImage,
  warnings: string[],
) {
  for (const location of p.story.locations) {
    const ref = p.references[location.id];
    const version = ref && approvedVersion(ref);
    add(
      "locations",
      location.id,
      { ...location, approvedVersion: version },
      version ? [image(version.assetId, `Локация ${location.name}`)] : [],
    );
    if (!version)
      warnings.push(`Нет утверждённого референса локации: ${location.name}`);
  }
}

function pageImages(visual: Visual, p: Project, image: AddImage) {
  if (visual.excluded) return [];
  const version = approvedVersion(visual);
  const keys = version
    ? [
        image(
          version.assetId,
          `${visual.id === p.cover?.id ? "Обложка" : "Страница"} ${visual.id}; утверждена`,
          undefined,
          version,
        ),
      ]
    : [];
  for (const solution of visual.visualSolutions ?? [])
    for (const id of solution.referenceAssetIds)
      keys.push(
        image(id, `Использованный приём ${solution.name} на ${visual.id}`),
      );
  return keys;
}

function addPages(p: Project, add: AddEntity, image: AddImage) {
  const approvedProject = structuredClone(p);
  for (const page of approvedProject.pages)
    page.activeVersionId = approvedVersion(page)?.id;
  for (const visual of [...p.pages, ...(p.cover ? [p.cover] : [])]) {
    add(
      "pages",
      visual.id,
      {
        id: visual.id,
        excluded: !!visual.excluded,
        brief: visual.brief,
        activeVersionId: visual.activeVersionId,
        approvedVersion: approvedVersion(visual),
        visualSolutions: visual.visualSolutions ?? [],
        solutionPreferences: visual.solutionPreferences,
        letteringPlan: visual.letteringPlan,
      },
      pageImages(visual, p, image),
    );
    if (p.pages.some((page) => page.id === visual.id))
      add("continuity", visual.id, {
        snapshot: continuitySnapshot(approvedProject, visual),
        review: visual.continuityReview,
        transition: visual.continuityTransition,
      });
  }
}

export function buildProjectContext(
  project: Project,
  sources: ContextSources,
): ProjectContext {
  const p = structuredClone(project);
  const sections: ProjectContext["sections"] = {
    project: [],
    story: [],
    script: [],
    style: [],
    characters: [],
    locations: [],
    continuity: [],
    visualLibrary: [],
    pages: [],
    effects: [],
  };
  const { attachments, image } = imageCollector(p);
  const warnings: string[] = [];
  const add = (
    section: Section,
    id: string,
    data: unknown,
    imageKeys: string[] = [],
  ) => {
    const entry: ContextEntity = {
      key: `${section}:${id}`,
      id,
      data,
      imageKeys: [...new Set(imageKeys)],
    };
    sections[section].push(entry);
  };
  add("project", p.id, {
    id: p.id,
    title: p.story.title,
    publication: publicationInfo(p),
    coverSettings: coverOptions(p),
    globalInstructions: p.globalInstructions,
    wishes: p.contextBrief,
    pageOrder: p.pages.map((page) => page.id),
    setup: p.setup,
  });
  add("story", p.id, { ...p.story, idea: p.idea });
  add("script", p.id, p.script);
  if (!p.script) warnings.push("Сценарий ещё не подготовлен");
  const styleIds = activeStyleExamples(p.style);
  add(
    "style",
    p.style.id,
    {
      ...p.style,
      exampleAssetIds: styleIds,
      referenceNotes: Object.fromEntries(
        styleIds.flatMap((id) =>
          p.style.referenceNotes?.[id]
            ? [[id, p.style.referenceNotes[id]]]
            : [],
        ),
      ),
    },
    styleIds.map((id) => image(id, `Стиль ${p.style.name}`)),
  );
  addCharacters(p, add, image, warnings);
  addLocations(p, add, image, warnings);
  for (const solution of sources.solutions.filter(
    (entry) => entry.status !== "archived",
  ))
    add(
      "visualLibrary",
      solution.id,
      solution,
      solution.referenceAssetIds.map((id) =>
        image(id, `Приём ${solution.name}`, solution.id),
      ),
    );
  addPages(p, add, image);
  add("effects", p.id, {
    rules: p.globalInstructions,
    pages:
      p.script?.pages.map((page) => ({
        id: page.id,
        frames: page.frames.map((frame) => ({
          id: frame.id,
          effects: frame.effects,
        })),
      })) ?? [],
  });
  return projectContextSchema.parse({
    manifest: {
      format: "comic-studio-context",
      formatVersion: 1,
      exportId: uid(),
      projectId: p.id,
      sourceRevision: p.revision,
      createdAt: new Date().toISOString(),
      mode: "full",
    },
    instructions: `${CONTEXT_INSTRUCTIONS}\n\n${PAGE_COMPOSITION_PROTOCOL}`,
    sections,
    attachments,
    warnings,
    responseFormats: {},
  });
}
