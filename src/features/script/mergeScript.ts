import { scenarioId } from "./scriptIdentity";
import { frameVisualKeys } from "../../shared/frameVisualSchema";
import {
  makeFrame,
  makePage,
  type Project,
  type ScriptDocument,
  type Frame,
  createProject,
} from "../../shared/model";
import { trashEntity } from "../projects/trashCommands";
import { exportScript } from "./exportScript";
import { layoutLettering } from "../lettering/layoutLettering";
import { validateScriptResources } from "./parseScript";
import { projectSchema } from "../../shared/projectSchema";
import { variantTextChange } from "./variantTextChange";
import { layoutPage } from "../pages/geometry";
export type Conflict = {
  key: string;
  entityId: string;
  field: string;
  local: unknown;
  incoming: unknown;
  defaultChoice: "local";
};
export type ImportPreview = {
  baseRevision: number;
  incoming: ScriptDocument;
  conflicts: Conflict[];
  additions: string[];
  updates: string[];
  deletions: string[];
  pageDeletions: string[];
};
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export function previewImport(
  p: Project,
  incoming: ScriptDocument,
): ImportPreview {
  if (
    p.exchange.scenarioId &&
    incoming.scenarioId &&
    p.exchange.scenarioId !== incoming.scenarioId
  )
    throw Error("Другой сценарий: создайте отдельный комикс");
  if (incoming.comicId !== p.id)
    throw Error("Другой комикс: создайте отдельный проект");
  if (!same(incoming.style, p.style))
    throw Error("Стиль текущего комикса менять нельзя");
  validateScriptResources(p, incoming);
  if (
    incoming.baseExchangeRevision !== p.exchange.revision &&
    !(
      !p.styleLocked &&
      incoming.baseExchangeRevision === null &&
      p.exchange.revision === 0
    )
  )
    throw Error(
      "Устаревшая база обмена. Экспортируйте актуальный сценарий и повторите изменения в чате.",
    );
  const base = p.exchange.lastExported ?? p.exchange.lastAccepted;
  const baseStory = base?.story ?? createProject().story;
  const preview: ImportPreview = {
    baseRevision: p.revision,
    incoming: structuredClone(incoming),
    conflicts: [],
    additions: [],
    updates: [],
    deletions: [],
    pageDeletions: p.pages
      .filter((s) => !incoming.pages.some((n) => n.id === s.id))
      .map((s) => s.id),
  };
  const local = { story: p.story };
  const localLayout = p.pages.map((s) => ({
    id: s.id,
    templateId: s.templateId,
    frameIds: s.frameIds,
  }));
  const sourceLayout = (doc: ScriptDocument | null | undefined) =>
    doc?.pages.map((s) => ({
      id: s.id,
      templateId: s.templateId ?? `grid-${s.frames.length}`,
      frameIds: s.frames.map((f) => f.id),
    }));
  if (
    base &&
    !same(localLayout, sourceLayout(base)) &&
    !same(sourceLayout(incoming), sourceLayout(base)) &&
    !same(localLayout, sourceLayout(incoming))
  )
    preview.conflicts.push({
      key: "layout",
      entityId: "Страницы",
      field: "Порядок и расположение кадров",
      local: localLayout,
      incoming: sourceLayout(incoming),
      defaultChoice: "local",
    });
  const baseFrames = base?.pages.flatMap((s) => s.frames) ?? [];
  const incomingIds = new Set(
    incoming.pages.flatMap((s) => s.frames.map((f) => f.id)),
  );
  for (const key of [
    "title",
    "idea",
    "plot",
    "setting",
    "details",
    "characters",
    "locations",
    "assetIds",
    "requestedFrameRange",
  ] as const) {
    if (
      !same(local.story[key], incoming.story[key]) &&
      !same(local.story[key], baseStory[key]) &&
      !same(incoming.story[key], baseStory[key])
    )
      preview.conflicts.push({
        key: `story.${key}`,
        entityId: "story",
        field: key,
        local: local.story[key],
        incoming: incoming.story[key],
        defaultChoice: "local",
      });
  }
  for (const f of incoming.pages.flatMap((s) => s.frames)) {
    const old = p.frames[f.id],
      bf = baseFrames.find((b) => b.id === f.id);
    if (!old) {
      preview.additions.push(f.id);
      continue;
    }
    if (!same(f, bf)) preview.updates.push(f.id);
    for (const key of [
      "action",
      "composition",
      "characterIds",
      "locationIds",
      "texts",
      ...frameVisualKeys,
    ] as const)
      if (
        !same(old[key], f[key]) &&
        !same(old[key], bf?.[key]) &&
        !same(f[key], bf?.[key])
      )
        preview.conflicts.push({
          key: `${f.id}.${key}`,
          entityId: f.id,
          field: key,
          local: old[key],
          incoming: f[key],
          defaultChoice: "local",
        });
    for (const v of old.variants)
      for (const t of v.lettering) {
        const change = variantTextChange(f, v.id, t, incoming, base);
        if (change && !preview.updates.includes(f.id))
          preview.updates.push(f.id);
        if (
          change &&
          (change.text === null ||
            (t.text !== change.text && t.text !== change.before))
        )
          preview.conflicts.push({
            key: `${v.id}.${t.id}`,
            entityId: f.id,
            field: `Вариант ${v.id.slice(0, 8)} · текст`,
            local: t.text,
            incoming: change.text ?? "(удалить)",
            defaultChoice: "local",
          });
      }
  }
  preview.deletions = Object.keys(p.frames).filter(
    (id) => !incomingIds.has(id),
  );
  return preview;
}
export function applyImport(
  project: Project,
  preview: ImportPreview,
  choices: Record<string, "local" | "incoming">,
): Project {
  if (project.revision !== preview.baseRevision)
    throw Error("Проект изменился. Откройте просмотр импорта заново.");
  let p = structuredClone(project);
  const incoming = preview.incoming,
    base = p.exchange.lastExported ?? p.exchange.lastAccepted;
  const baseStory = base?.story ?? createProject().story;
  const choose = (key: string) => choices[key] ?? "local";
  for (const key of [
    "title",
    "idea",
    "plot",
    "setting",
    "details",
    "characters",
    "locations",
    "assetIds",
    "requestedFrameRange",
  ] as const) {
    const conflict = preview.conflicts.some((c) => c.key === `story.${key}`);
    if (conflict && choose(`story.${key}`) === "local") continue;
    if (
      same(incoming.story[key], baseStory[key]) &&
      !same(p.story[key], baseStory[key])
    )
      continue;
    Object.assign(p.story, { [key]: structuredClone(incoming.story[key]) });
  }
  const baseLayout = base?.pages.map((s) => ({
    id: s.id,
    templateId: s.templateId ?? `grid-${s.frames.length}`,
    frameIds: s.frames.map((f) => f.id),
  }));
  const incomingLayout = incoming.pages.map((s) => ({
    id: s.id,
    templateId: s.templateId ?? `grid-${s.frames.length}`,
    frameIds: s.frames.map((f) => f.id),
  }));
  const keepLocalLayout =
    base &&
    (same(incomingLayout, baseLayout) ||
      (preview.conflicts.some((c) => c.key === "layout") &&
        choose("layout") === "local"));
  const targetLayout = keepLocalLayout
    ? p.pages.map((s) => ({
        id: s.id,
        templateId: s.templateId,
        frameIds: s.frameIds,
      }))
    : incomingLayout;
  const retained = new Set(targetLayout.flatMap((s) => s.frameIds));
  const oldPages = new Map(p.pages.map((s) => [s.id, s]));
  for (const old of p.pages.filter(
    (s) => !targetLayout.some((n) => n.id === s.id),
  )) {
    // Frames still present in the incoming story are moving, not being deleted.
    p.pages.find((s) => s.id === old.id)!.frameIds = old.frameIds.filter(
      (id) => !retained.has(id),
    );
    p = trashEntity(p, "page", old.id);
  }
  for (const id of Object.keys(p.frames).filter((id) => !retained.has(id)))
    p = trashEntity(p, "frame", id);
  p.pages = targetLayout.map((s) => ({
    ...structuredClone(oldPages.get(s.id) ?? makePage(s.id, [])),
    templateId: s.templateId,
    frameIds: [...s.frameIds],
    ...(s.templateId === "custom" &&
    oldPages.has(s.id) &&
    !same(oldPages.get(s.id)!.frameIds, s.frameIds)
      ? { layoutNeedsAdaptation: true }
      : {}),
  }));
  for (const f of incoming.pages.flatMap((s) => s.frames)) {
    if (!retained.has(f.id)) continue;
    if (!p.frames[f.id]) {
      p.frames[f.id] = makeFrame(f);
      continue;
    }
    const old = p.frames[f.id],
      bf = base?.pages.flatMap((s) => s.frames).find((s) => s.id === f.id);
    for (const key of [
      "action",
      "composition",
      "characterIds",
      "locationIds",
      "texts",
      ...frameVisualKeys,
    ] as const) {
      if (
        preview.conflicts.some((c) => c.key === `${f.id}.${key}`) &&
        choose(`${f.id}.${key}`) === "local"
      )
        continue;
      if (same(f[key], bf?.[key]) && !same(old[key], bf?.[key])) continue;
      Object.assign(old, { [key]: structuredClone(f[key]) });
    }
    for (const v of old.variants) {
      for (const t of [...v.lettering]) {
        const change = variantTextChange(old, v.id, t, incoming, base);
        if (!change) continue;
        const conflict = preview.conflicts.some(
          (c) => c.key === `${v.id}.${t.id}`,
        );
        if (conflict && choose(`${v.id}.${t.id}`) === "local") continue;
        if (change.text === null) {
          v.lettering = v.lettering.filter((x) => x.id !== t.id);
          continue;
        }
        t.text = change.text;
      }
      const absent = old.texts.filter(
        (t) =>
          !bf?.texts.some((b) => b.id === t.id) &&
          !v.lettering.some((l) => l.sourceTextId === t.id),
      );
      const page = p.pages.find((page) => page.frameIds.includes(f.id));
      v.lettering.push(
        ...layoutLettering(
          absent,
          p.style,
          (page && layoutPage(page).get(f.id)) ?? {
            x: 0,
            y: 0,
            width: 500,
            height: 800,
          },
        ),
      );
    }
    old.prompt.sourceRevision = -1;
  }
  p.exchange.scenarioId = p.exchange.scenarioId ?? scenarioId(incoming);
  p.exchange.sourceComicId = p.exchange.sourceComicId ?? incoming.comicId;
  p.exchange.lastAccepted = {
    ...structuredClone(incoming),
    scenarioId: p.exchange.scenarioId,
  };
  p.exchange.lastExported = null;
  p.exchange.revision++;
  p.styleLocked = true;
  return projectSchema.parse(p);
}
