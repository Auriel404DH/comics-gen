import type { Project, Asset } from "../../shared/model";
import type { PromptConfig, PromptReference } from "../../shared/promptSchema";
import { useAsset } from "../frames/useAsset";
import {
  referenceInstructions,
  resolvePromptReferences,
  selectReferenceIds,
} from "./referenceSelection";

const labels: Record<PromptReference["role"], string> = {
  style: "Стиль",
  character: "Персонаж",
  location: "Локация",
  object: "Предмет",
  continuity: "Непрерывность",
  composition: "Композиция",
  "previous-variant": "Исправляемое изображение",
  geometry: "Геометрия",
};
function Thumbnail({ asset }: { asset: Asset }) {
  const url = useAsset({
    ...asset,
    previewPath: asset.thumbnailPath ?? asset.previewPath,
  });
  return url ? (
    <img
      src={url}
      alt="Выбранный референс"
      width={64}
      height={64}
      style={{ objectFit: "cover" }}
    />
  ) : null;
}
export function PromptReferencePicker({
  project: p,
  frameId,
  config,
  onChange,
}: {
  project: Project;
  frameId: string;
  config: PromptConfig;
  onChange: (config: PromptConfig) => void;
}) {
  const selected = resolvePromptReferences(p, frameId, config),
    current = p.frames[frameId].variants.find(
      (v) => v.id === p.frames[frameId].activeVariantId,
    )?.assetId;
  const change = (ref: PromptReference) =>
    onChange({
      ...config,
      references: [
        ...(config.references ?? []).filter((r) => r.assetId !== ref.assetId),
        ref,
      ],
    });
  const ids = [...new Set([...Object.keys(p.assets), ...config.referenceIds])];
  return (
    <details>
      <summary>Референсы · {selected.length}</summary>
      <p className="muted small">
        Прикрепляйте файлы в указанном порядке. Идентификаторы сами по себе не
        передают изображение в ChatGPT.
      </p>
      <button
        onClick={() =>
          onChange({
            ...config,
            referenceIds: selectReferenceIds(p, frameId),
            references: [],
          })
        }
      >
        Подобрать референсы заново
      </button>
      <div style={{ maxHeight: 180, overflow: "auto" }}>
        {ids.map((id) => (
          <label className="row" key={id}>
            <input
              type="checkbox"
              style={{ width: 16 }}
              aria-label={`Референс ${id}`}
              disabled={config.mode === "refine" && id === current}
              checked={
                config.referenceIds.includes(id) ||
                (config.mode === "refine" && id === current)
              }
              onChange={(e) =>
                onChange({
                  ...config,
                  referenceIds: e.target.checked
                    ? [...config.referenceIds, id]
                    : config.referenceIds.filter((r) => r !== id),
                })
              }
            />
            {p.assets[id]
              ? `${id.slice(0, 12)} · ${p.assets[id].width}×${p.assets[id].height}`
              : `Недоступен: ${id}`}
          </label>
        ))}
      </div>
      {selected.length > 8 && (
        <p className="warning">
          Много конкурирующих референсов. Проверьте назначение каждого; ручной
          выбор сохранён.
        </p>
      )}
      {selected.map((ref, i) => (
        <div className="card" key={ref.assetId}>
          <div className="row">
            <Thumbnail asset={p.assets[ref.assetId]} />
            <strong>Reference {i + 1}</strong>
          </div>
          <label>Назначение</label>
          <select
            aria-label={`Назначение Reference ${i + 1}`}
            value={ref.role}
            disabled={config.mode === "refine" && ref.assetId === current}
            onChange={(e) => {
              const role = e.target.value as PromptReference["role"];
              const { entityId: _entity, ...rest } = ref;
              change({
                ...rest,
                role,
                instruction: referenceInstructions[role],
              });
            }}
          >
            {Object.entries(labels).map(([id, label]) => (
              <option value={id} key={id}>
                {label}
              </option>
            ))}
          </select>
          {(ref.role === "character" || ref.role === "location") && (
            <select
              aria-label={`Объект Reference ${i + 1}`}
              value={ref.entityId ?? ""}
              onChange={(e) =>
                change({ ...ref, entityId: e.target.value || undefined })
              }
            >
              <option value="">Не указан</option>
              {(ref.role === "character"
                ? p.story.characters
                : p.story.locations
              ).map((entity) => (
                <option value={entity.id} key={entity.id}>
                  {entity.name || entity.id}
                </option>
              ))}
            </select>
          )}
          <label>Приоритет</label>
          <input
            aria-label={`Приоритет Reference ${i + 1}`}
            disabled={config.mode === "refine" && ref.assetId === current}
            type="number"
            value={ref.priority}
            onChange={(e) =>
              change({ ...ref, priority: Number(e.target.value) })
            }
          />
          <label>Инструкция · English</label>
          <input
            aria-label={`Инструкция Reference ${i + 1}`}
            disabled={config.mode === "refine" && ref.assetId === current}
            value={ref.instruction ?? ""}
            onChange={(e) => change({ ...ref, instruction: e.target.value })}
          />
          {ref.entityId && (
            <p className="small">
              {p.story.characters.find((c) => c.id === ref.entityId)?.name ??
                p.story.locations.find((l) => l.id === ref.entityId)?.name ??
                ref.entityId}
            </p>
          )}
        </div>
      ))}
    </details>
  );
}
