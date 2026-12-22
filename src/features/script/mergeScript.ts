import {
  makeFrame,
  makePage,
  type Project,
  type ScriptDocument,
  type Frame,
} from "../../shared/model";
import { trashEntity } from "../projects/trashCommands";
import { exportScript } from "./exportScript";
import { layoutLettering } from "../lettering/layoutLettering";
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
};
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export function previewImport(
  p: Project,
  incoming: ScriptDocument,
): ImportPreview {
  if (incoming.comicId !== p.id)
    throw Error("Другой комикс: создайте отдельный проект");
  if (!same(incoming.style, p.style))
    throw Error("Стиль текущего комикса менять нельзя");
  if (incoming.baseExchangeRevision !== p.exchange.revision)
    throw Error(
      "Устаревшая база обмена. Экспортируйте актуальный сценарий и повторите изменения в чате.",
    );
  const base = p.exchange.lastExported ?? p.exchange.lastAccepted;
  const preview: ImportPreview = {
    baseRevision: p.revision,
    incoming: structuredClone(incoming),
    conflicts: [],
    additions: [],
    updates: [],
    deletions: [],
  };
  const local = exportScript(p);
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
      !same(local.story[key], base?.story[key]) &&
      !same(incoming.story[key], base?.story[key])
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
        const next = f.texts.find((s) => s.id === t.sourceTextId),
          before = bf?.texts.find((s) => s.id === t.sourceTextId);
        if (
          t.sourceTextId &&
          (!next ||
            (!same(next.text, before?.text) &&
              t.text !== next.text &&
              t.text !== before?.text))
        )
          preview.conflicts.push({
            key: `${v.id}.${t.id}`,
            entityId: f.id,
            field: `Вариант ${v.id.slice(0, 8)} · текст`,
            local: t.text,
            incoming: next?.text ?? "(удалить)",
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
      same(incoming.story[key], base?.story[key]) &&
      !same(p.story[key], base?.story[key])
    )
      continue;
    Object.assign(p.story, { [key]: structuredClone(incoming.story[key]) });
  }
  for (const id of preview.deletions) p = trashEntity(p, "frame", id);
  const oldPages = new Map(p.pages.map((s) => [s.id, s]));
  for (const old of p.pages.filter(
    (s) => !incoming.pages.some((n) => n.id === s.id),
  )) {
    // Frames still present in the incoming story are moving, not being deleted.
    const retained=new Set(incoming.pages.flatMap(s=>s.frames.map(f=>f.id)));
    p.pages.find(s=>s.id===old.id)!.frameIds=old.frameIds.filter(id=>!retained.has(id));
    p = trashEntity(p, "page", old.id);
  }
  p.pages = incoming.pages.map((s) => ({
    ...structuredClone(oldPages.get(s.id) ?? makePage(s.id, [])),
    templateId: s.templateId ?? `grid-${s.frames.length}`,
    frameIds: s.frames.map((f) => f.id),
  }));
  for (const f of incoming.pages.flatMap((s) => s.frames)) {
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
        if (!t.sourceTextId) continue;
        const next = f.texts.find((s) => s.id === t.sourceTextId),
          before = bf?.texts.find((s) => s.id === t.sourceTextId);
        const conflict = preview.conflicts.some(
          (c) => c.key === `${v.id}.${t.id}`,
        );
        if (conflict && choose(`${v.id}.${t.id}`) === "local") continue;
        if (!next) {
          v.lettering = v.lettering.filter((x) => x.id !== t.id);
          continue;
        }
        if (
          next.text !== before?.text &&
          (t.text === before?.text || choose(`${v.id}.${t.id}`) === "incoming")
        )
          t.text = next.text;
      }
      const absent = f.texts.filter(
        (t) => !v.lettering.some((l) => l.sourceTextId === t.id),
      );
      v.lettering.push(
        ...layoutLettering(absent, p.style, {
          x: 0,
          y: 0,
          width: 500,
          height: 800,
        }),
      );
    }
    old.prompt.sourceRevision = -1;
  }
  p.exchange.lastAccepted = structuredClone(incoming);
  p.exchange.lastExported = null;
  return p;
}
