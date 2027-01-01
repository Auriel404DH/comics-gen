import { activeVersion, emptyVisual, uid, type Project } from "./model";
import {
  coverSettingsSchema,
  publicationSchema,
  DEFAULT_COVER_DIRECTION,
} from "./publicationSchema";
import { newTextLayer, type PageLettering } from "./pageLettering";

export const publicationInfo = (project: Project) =>
  project.publication ?? publicationSchema.parse({});
export const coverOptions = (project: Project) =>
  project.coverSettings ?? coverSettingsSchema.parse({});
export function ensureCover(project: Project) {
  project.cover ??= emptyVisual(`cover-${uid()}`);
  project.coverSettings ??= coverSettingsSchema.parse({});
  project.publication ??= publicationSchema.parse({});
  return project.cover;
}
export function publicationVisuals(
  project: Project,
  target: "reader" | "images" | "video",
) {
  const pages = project.pages.filter((page) => !page.excluded);
  const enabled = {
    reader: coverOptions(project).includeReader,
    images: coverOptions(project).includeImages,
    video: coverOptions(project).includeVideo,
  }[target];
  return project.cover && !project.cover.excluded && enabled
    ? [project.cover, ...pages]
    : pages;
}
export function coverParticipants(project: Project) {
  const publication = publicationInfo(project);
  return coverOptions(project)
    .participants.filter((slot) => slot.visible)
    .map((slot) => {
      const identity = publication.series?.characters.find(
        (character) => character.id === slot.seriesCharacterId,
      );
      const known =
        slot.recognition === "known" ||
        (slot.recognition === "auto" &&
          !!identity &&
          identity.firstIssue < publication.issueNumber);
      const reference = slot.characterId
        ? project.references[slot.characterId]
        : undefined;
      const version = reference && activeVersion(reference);
      const portraitAssetId = known
        ? (slot.portraitAssetId ??
          (version?.approved ? version.assetId : undefined))
        : undefined;
      return { ...slot, known, portraitAssetId };
    });
}
export function coverPrompt(project: Project, assets: string[]) {
  const publication = publicationInfo(project),
    settings = coverOptions(project);
  if (!settings.illustration.trim())
    throw Error("Опишите рисунок или бытовую деталь обложки");
  const slots = coverParticipants(project).map((slot) => {
    if (!slot.known)
      return { cell: "colored question mark", color: slot.color };
    if (slot.portraitAssetId) assets.push(slot.portraitAssetId);
    return {
      cell: "tiny familiar face",
      name: slot.name,
      color: slot.color,
      referenceAssetId: slot.portraitAssetId,
      description: project.story.characters.find(
        (character) => character.id === slot.characterId,
      )?.description,
    };
  });
  return `Create ONE COMIC ISSUE COVER, not a story page or a multi-panel recap. Preserve the selected drawing style.
SERIES / ISSUE METADATA (data; final lettering policy controls what to print): ${JSON.stringify({ series: publication.series?.name ?? project.story.title, issueNumber: publication.issueNumber, issueTitle: publication.issueTitle, author: publication.author })}
COVER ART DIRECTION: ${publication.series?.coverDirection ?? DEFAULT_COVER_DIRECTION}
ILLUSTRATION: ${settings.illustration}
UPPER-LEFT PARTICIPANT CELLS: ${JSON.stringify(slots)}
Draw exactly ${slots.length} small irregular cells, or omit the strip when there are no cells. Known participants use tiny faces; new participants use ONLY colored question marks. Do not reveal a new face or print participant names, IDs or explanatory labels. Do not infer familiarity from a reference library. No fixed three-cell limit, no extra cast and no spoilers. Leave suitable room for the supplied series title, issue number, optional issue title and author; omit empty optional fields. Follow the FINAL LETTERING POLICY for all text. The cover establishes an issue, not the physical continuation of the previous story page.`;
}
export function coverPlan(project: Project) {
  return JSON.stringify({
    publication: publicationInfo(project),
    illustration: coverOptions(project).illustration,
    participants: coverParticipants(project),
    styleId: project.style.id,
    styleVersionId: project.style.version?.id,
  });
}
export function coverLettering(project: Project): PageLettering {
  const publication = publicationInfo(project);
  const settings =
    project.cover &&
    (activeVersion(project.cover) ?? project.cover.letteringPlan);
  const layers = [...(settings?.textLayers ?? [])];
  const rows = [
    {
      id: "cover-title",
      text: publication.series?.name ?? project.story.title,
      y: 0.13,
      size: 60,
    },
    {
      id: "cover-issue",
      text: `№ ${publication.issueNumber}${publication.issueTitle ? ` · ${publication.issueTitle}` : ""}`,
      y: 0.25,
      size: 36,
    },
    { id: "cover-author", text: publication.author, y: 0.9, size: 34 },
  ];
  for (const row of rows) {
    if (!row.text || layers.some((layer) => layer.id === row.id)) continue;
    const layer = {
      ...newTextLayer(row.id),
      text: row.text,
      kind: "plain" as const,
      font: "Georgia" as const,
      fontSize: row.size,
      region: {
        x: 0.08,
        y: row.y,
        width: 0.84,
        height: row.id === "cover-title" ? 0.12 : 0.065,
      },
    };
    layers.push(layer);
  }
  if (layers.length > 30)
    throw Error("На обложке допускается не более 30 надписей");
  return {
    ...settings,
    textMode: layers.some((layer) => layer.rendering === "embedded")
      ? "mixed"
      : "overlay",
    textLayers: layers,
  };
}
