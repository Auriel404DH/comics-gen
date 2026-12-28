import type { Project, ScriptDocument } from "../../shared/model";
import { frameVisualSchema } from "../../shared/frameVisualSchema";
export function exportScript(p: Project): ScriptDocument {
  if (!p.pages.some((page) => page.frameIds.length))
    throw Error("Добавьте хотя бы один кадр перед экспортом сценария");
  return {
    schemaVersion: 1,
    scenarioId:
      p.exchange.scenarioId ??
      p.exchange.lastAccepted?.scenarioId ??
      `scenario-${p.id}`,
    comicId: p.id,
    baseExchangeRevision: p.exchange.revision,
    style: structuredClone(p.style),
    story: structuredClone(p.story),
    pages: p.pages
      .filter((s) => s.frameIds.length)
      .map((s) => ({
        id: s.id,
        templateId: s.templateId,
        frames: s.frameIds.map((id) => {
          const f = p.frames[id];
          return {
            ...frameVisualSchema.parse(f),
            id: f.id,
            action: f.action,
            composition: f.composition,
            characterIds: [...f.characterIds],
            locationIds: [...f.locationIds],
            texts: structuredClone(f.texts),
          };
        }),
      })),
    variantTextOverrides: Object.values(p.frames).flatMap((f) =>
      f.variants.flatMap((v) =>
        v.lettering.map((t) => ({
          frameId: f.id,
          variantId: v.id,
          textId: t.sourceTextId ?? t.id,
          text: t.text,
        })),
      ),
    ),
  };
}
