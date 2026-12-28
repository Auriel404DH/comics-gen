import type { Project } from "../../shared/model";
import { buildPrompt } from "./buildPrompt";
import { promptConfig } from "./panelPromptContext";
import { resolvePromptReferences } from "./referenceSelection";

export function buildStoryPromptBundle(p: Project) {
  const panels = p.pages
    .flatMap((page) => page.frameIds)
    .map((id) => {
      const frame = p.frames[id],
        config = promptConfig(p, id);
      if (frame.prompt.text && frame.prompt.sourceRevision < 0)
        throw Error(
          "Есть устаревшие промпты. Проверьте и подтвердите их в соответствующих кадрах.",
        );
      return {
        text:
          frame.prompt.text ||
          buildPrompt(
            p,
            id,
            config.mode,
            config.notes,
            config.referenceIds,
            config,
          ),
        references: resolvePromptReferences(p, id, config),
      };
    });
  const references = [
    ...new Map(
      panels.flatMap((panel) => panel.references).map((r) => [r.assetId, r]),
    ).values(),
  ];
  const text = panels
    .map((panel, i) => {
      const mapping = panel.references.map((ref, index) => {
        const asset = p.assets[ref.assetId],
          ext = (asset.previewPath ?? asset.path).match(/\.[^./]+$/)?.[0] ?? "";
        return `For this panel, Reference ${index + 1} is Attachment ${references.findIndex((r) => r.assetId === ref.assetId) + 1}: refs/${ref.assetId}${ext}.`;
      });
      return [`PANEL ${i + 1}`, ...mapping, panel.text].join("\n");
    })
    .join("\n\n---\n\n");
  return { text, references };
}
