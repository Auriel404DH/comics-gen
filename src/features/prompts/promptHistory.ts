import { uid, type Project } from "../../shared/model";
import type { PromptConfig, PromptRecord } from "../../shared/promptSchema";
import { promptRecordSchema } from "../../shared/promptSchema";
import { promptConfig } from "./panelPromptContext";
import { resolvePromptReferences } from "./referenceSelection";

export function preparePrompt(
  project: Project,
  id: string,
  text: string,
  settings: PromptConfig,
  manual: boolean,
  sentText?: string,
): Project {
  const p = structuredClone(project),
    frame = p.frames[id];
  if (!frame) throw Error("Кадр не найден");
  const config = promptConfig(p, id, settings);
  config.referenceIds = [...new Set(config.referenceIds)].filter(
    (id) => !!p.assets[id],
  );
  const references = resolvePromptReferences(p, id, config);
  config.references = references.filter((r) =>
    config.referenceIds.includes(r.assetId),
  );
  const content = {
    frameId: id,
    text,
    config,
    style: structuredClone(p.style),
    references,
    characterDescriptions: Object.fromEntries(
      p.story.characters
        .filter((c) => frame.characterIds.includes(c.id))
        .map((c) => [c.id, c.description]),
    ),
    ...(sentText !== undefined ? { sentText } : {}),
    ...(config.mode === "refine" && frame.activeVariantId
      ? { parentVariantId: frame.activeVariantId }
      : {}),
    outputKind: "full-panel" as const,
  };
  frame.promptHistory ??= [];
  const candidate = promptRecordSchema.parse({
    ...content,
    id: uid(),
    preparedAt: new Date().toISOString(),
    sourceRevision: p.revision,
  });
  const fingerprint = ({
    id: _id,
    preparedAt: _at,
    sourceRevision: _revision,
    ...saved
  }: PromptRecord) => JSON.stringify(saved);
  let record = frame.promptHistory
    .slice()
    .reverse()
    .find((saved) => fingerprint(saved) === fingerprint(candidate));
  if (!record) {
    record = candidate;
    frame.promptHistory.push(record);
  }
  frame.prompt = {
    text,
    config,
    sourceRevision: p.revision,
    manuallyEdited: manual,
    recordId: record.id,
  };
  frame.referenceIds = [...config.referenceIds];
  return p;
}
export function promptRecordForImport(
  project: Project,
  id: string,
): { project: Project; record?: PromptRecord } {
  const frame = project.frames[id];
  const record = frame.promptHistory?.find(
    (r) => r.id === frame.prompt.recordId,
  );
  if (record || !frame.prompt.text.trim()) return { project, record };
  const p = preparePrompt(
    project,
    id,
    frame.prompt.text,
    promptConfig(project, id),
    frame.prompt.manuallyEdited,
  );
  return { project: p, record: p.frames[id].promptHistory?.at(-1) };
}
