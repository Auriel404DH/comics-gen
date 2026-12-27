import type { Project, ScriptDocument } from "../../shared/model";

// Old exports already carry a stable comicId. Namespace it instead of assigning
// a random ID on every read of the same legacy file.
export const scenarioId = (doc: ScriptDocument) =>
  doc.scenarioId ?? `scenario-${doc.comicId}`;
export function usesScript(project: Project, doc: ScriptDocument): boolean {
  const saved = project.exchange.lastAccepted ?? project.exchange.lastExported;
  if (!saved) return false;
  const boundId = project.exchange.scenarioId ?? saved.scenarioId;
  if (boundId && doc.scenarioId) return boundId === doc.scenarioId;
  if (
    boundId === scenarioId(doc) ||
    project.exchange.sourceComicId === doc.comicId ||
    project.id === doc.comicId ||
    saved.comicId === doc.comicId
  )
    return true;
  // Before scenarioId existed, initial import rewrote comicId. Recover that
  // association using stable entity IDs rather than title or mutable prose.
  const layout = (s: ScriptDocument) =>
    s.pages.map((p) => [p.id, p.frames.map((f) => f.id)]);
  return (
    !boundId &&
    saved.style.id === doc.style.id &&
    JSON.stringify(layout(saved)) === JSON.stringify(layout(doc))
  );
}
export function prepareScriptUpdate(
  project: Project,
  doc: ScriptDocument,
): ScriptDocument {
  if (!usesScript(project, doc) || doc.baseExchangeRevision !== null)
    return doc;
  return {
    ...doc,
    comicId: project.id,
    baseExchangeRevision: project.exchange.revision,
  };
}
