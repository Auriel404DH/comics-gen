import { useState } from "react";
import type { Project } from "../../shared/model";
import type { PromptConfig } from "../../shared/promptSchema";
import {
  createGeometryReference,
  attachGeometryReference,
} from "./geometryReference";
import {
  changeProject,
  showError,
  flushProject,
} from "../projects/projectStore";
import { geometrySignature } from "../pages/panelSafety";
import { referenceInstructions } from "./referenceSelection";
export function GeometryReferenceTools({
  project: p,
  frameId,
  config,
  onChange,
}: {
  project: Project;
  frameId: string;
  config: PromptConfig;
  onChange: (c: PromptConfig) => void;
}) {
  const [busy, setBusy] = useState(false);
  const signature = geometrySignature(p, frameId);
  const stale = config.referenceIds.some(
    (id) =>
      p.assets[id]?.geometryFor?.frameId === frameId &&
      p.assets[id].geometryFor!.signature !== signature,
  );
  async function create() {
    setBusy(true);
    try {
      await flushProject();
      const asset = await createGeometryReference(p, frameId);
      if (!asset) return;
      if (!changeProject((q) => attachGeometryReference(q, frameId, asset)))
        throw Error("Не удалось сохранить схему в проекте");
      const previous = new Set(
        config.referenceIds.filter(
          (id) => p.assets[id]?.geometryFor?.frameId === frameId,
        ),
      );
      onChange({
        ...config,
        referenceIds: [
          ...config.referenceIds.filter((id) => !previous.has(id)),
          asset.id,
        ],
        references: [
          ...(config.references ?? []).filter((r) => !previous.has(r.assetId)),
          {
            assetId: asset.id,
            role: "geometry",
            priority: 10,
            instruction: referenceInstructions.geometry,
          },
        ],
      });
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <button disabled={busy} onClick={() => void create()}>
        {busy ? "Подготовка схемы…" : "Создать Geometry Reference"}
      </button>
      <p className="muted small">
        Техническая схема формы, обрезки, перекрытий и Safe Area. Прикрепляется
        как геометрия; её обозначения не должны появляться в арте.
      </p>
      {stale && (
        <p className="warning" role="status">
          Geometry Reference устарел после изменения панели. Создайте новую
          схему или снимите старое вложение.
        </p>
      )}
    </section>
  );
}
