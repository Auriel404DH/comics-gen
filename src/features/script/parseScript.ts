import { scriptAssetIds } from "./scriptResources";
import { scenarioId } from "./scriptIdentity";
import { scriptSchema } from "../../shared/scriptSchema";
import {
  type ScriptDocument,
  type Project,
  makeFrame,
  makePage,
} from "../../shared/model";
import { projectSchema } from "../../shared/projectSchema";
export function validateScriptResources(p: Project, script: ScriptDocument) {
  for (const id of scriptAssetIds(script))
    if (!p.assets[id]) throw Error(`Референс ${id} отсутствует в проекте`);
}
export type ValidationIssue = { path: string; message: string };
export function parseScript(
  text: string,
):
  | { ok: true; document: ScriptDocument }
  | { ok: false; issues: ValidationIssue[] } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return {
      ok: false,
      issues: [
        { path: "$", message: "Неверный JSON: проверьте запятые и кавычки." },
      ],
    };
  }
  const result = scriptSchema.safeParse(raw);
  if (!result.success)
    return {
      ok: false,
      issues: result.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      })),
    };
  const doc = result.data,
    issues: ValidationIssue[] = [];
  const ids = new Set<string>();
  const add = (id: string) => {
    if (ids.has(id))
      issues.push({ path: id, message: "Повторяющийся идентификатор" });
    ids.add(id);
  };
  [...doc.story.characters, ...doc.story.locations].forEach((e) => add(e.id));
  const chars = new Set(doc.story.characters.map((c) => c.id)),
    locations = new Set(doc.story.locations.map((l) => l.id));
  for (const p of doc.pages) {
    add(p.id);
    for (const f of p.frames) {
      add(f.id);
      f.texts.forEach((t) => {
        add(t.id);
        if (t.speakerId && !chars.has(t.speakerId))
          issues.push({ path: t.id, message: "Неизвестный говорящий" });
      });
      for (const c of f.characterIds)
        if (!chars.has(c))
          issues.push({ path: f.id, message: `Неизвестный персонаж: ${c}` });
      for (const l of f.locationIds)
        if (!locations.has(l))
          issues.push({ path: f.id, message: `Неизвестная локация: ${l}` });
    }
  }
  return issues.length ? { ok: false, issues } : { ok: true, document: doc };
}
export function createFromScript(
  draft: Project,
  script: ScriptDocument,
): Project {
  if (draft.pages.length || Object.keys(draft.frames).length)
    throw Error(
      "Существующие кадры требуют просмотра изменений, чтобы сохранить их в корзине",
    );
  validateScriptResources(draft, script);
  if (draft.styleLocked)
    throw Error("Для обновления используйте просмотр изменений");
  const standalone =
    script.comicId !== draft.id &&
    script.baseExchangeRevision === null &&
    draft.exchange.revision === 0 &&
    !draft.exchange.lastAccepted &&
    !draft.exchange.lastExported;
  if (script.comicId !== draft.id && !standalone)
    throw Error("Сценарий принадлежит другому комиксу");
  if (
    !standalone &&
    JSON.stringify(script.style) !== JSON.stringify(draft.style)
  )
    throw Error("Стиль сценария отличается от выбранного");
  const p = structuredClone(draft);
  if (standalone) p.style = structuredClone(script.style);
  p.story = structuredClone(script.story);
  p.pages = script.pages.map((s) =>
    makePage(
      s.id,
      s.frames.map((f) => f.id),
      s.templateId,
    ),
  );
  p.frames = Object.fromEntries(
    script.pages.flatMap((s) => s.frames.map((f) => [f.id, makeFrame(f)])),
  );
  p.styleLocked = true;
  p.exchange.scenarioId = scenarioId(script);
  p.exchange.sourceComicId = script.comicId;
  p.exchange.lastAccepted = {
    ...structuredClone(script),
    scenarioId: p.exchange.scenarioId,
  };
  p.exchange.lastAccepted.comicId = p.id;
  return projectSchema.parse(p);
}
