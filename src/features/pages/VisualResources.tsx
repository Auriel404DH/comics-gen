import { useState } from "react";
import { uid, type Project } from "../../shared/model";
import type { Run } from "../setup/Setup";
import { flushProject } from "../projects/projectStore";
import type { PromptReference } from "./pageWorkflow";
import { Thumbnail } from "./VisualThumbnail";

export function SavePageStyle({ assetId, run }: { assetId: string; run: Run }) {
  const [name, setName] = useState(""),
    [description, setDescription] = useState(""),
    [saved, setSaved] = useState(false);
  return (
    <details>
      <summary>Сохранить как новый стиль</summary>
      <label>
        Название стиля
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
        />
      </label>
      <label>
        Правила рисунка · English
        <textarea
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            setSaved(false);
          }}
        />
      </label>
      <button
        disabled={!name.trim() || !description.trim()}
        onClick={() =>
          void run(async () => {
            await flushProject();
            await window.comics.saveStyle({
              id: uid(),
              name: name.trim(),
              description: description.trim(),
              exampleAssetIds: [assetId],
            });
            setSaved(true);
          })
        }
      >
        Сохранить стиль с этой версией как примером
      </button>
      {saved && <p role="status">Стиль сохранён</p>}
    </details>
  );
}
export function PromptReferencePicker({
  p,
  currentAssetId,
  selected,
  onChange,
}: {
  p: Project;
  currentAssetId?: string;
  selected: PromptReference[];
  onChange: (refs: PromptReference[]) => void;
}) {
  const versions = [...p.pages, ...Object.values(p.references)]
    .flatMap((visual) => visual.versions)
    .filter((v) => v.assetId !== currentAssetId);
  if (!versions.length) return null;
  return (
    <details>
      <summary>Референсы для следующего запроса</summary>
      {versions.map((version) => {
        const ref = selected.find((r) => r.assetId === version.assetId);
        return (
          <div key={version.id} className="attachment">
            <Thumbnail asset={p.assets[version.assetId]} />
            <label>
              <input
                type="checkbox"
                checked={!!ref}
                onChange={(e) =>
                  onChange(
                    e.target.checked
                      ? [
                          ...selected,
                          {
                            assetId: version.assetId,
                            role: "Drawing technique only",
                          },
                        ]
                      : selected.filter((r) => r.assetId !== version.assetId),
                  )
                }
              />
              {version.note ||
                new Date(version.createdAt).toLocaleString("ru-RU")}
            </label>
            {ref && (
              <label>
                Роль · English
                <input
                  value={ref.role}
                  onChange={(e) =>
                    onChange(
                      selected.map((r) =>
                        r.assetId === version.assetId
                          ? { ...r, role: e.target.value }
                          : r,
                      ),
                    )
                  }
                />
              </label>
            )}
          </div>
        );
      })}
    </details>
  );
}
