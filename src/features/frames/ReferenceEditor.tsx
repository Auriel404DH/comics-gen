import type { Project } from "../../shared/model";
import {
  changeProject,
  flushProject,
  showError,
} from "../projects/projectStore";
import { useAsset } from "./useAsset";
function Thumb({
  project: p,
  id,
  onRemove,
}: {
  project: Project;
  id: string;
  onRemove: () => void;
}) {
  const url = useAsset(p.assets[id]);
  return (
    <div style={{ position: "relative" }}>
      {url && (
        <img
          src={url}
          style={{ width: 60, height: 60, objectFit: "cover", borderRadius: 5 }}
        />
      )}
      <button
        aria-label="Убрать референс"
        onClick={onRemove}
        style={{ padding: 2, position: "absolute", right: 0, top: 0 }}
      >
        ×
      </button>
    </div>
  );
}
export function ReferenceEditor({
  project: p,
  ids,
  onChange,
  disabled = false,
}: {
  project: Project;
  ids: string[];
  disabled?: boolean;
  onChange: (ids: string[], asset?: import("../../shared/model").Asset) => void;
}) {
  return (
    <>
      <div className="row" style={{ flexWrap: "wrap" }}>
        {ids.map((id) => (
          <Thumb
            key={id}
            project={p}
            id={id}
            onRemove={() => {
              if (!disabled) onChange(ids.filter((s) => s !== id));
            }}
          />
        ))}
      </div>
      <button
        disabled={disabled}
        style={{ marginTop: 8 }}
        onClick={async () => {
          try {
            await flushProject();
            const a = await window.comics.importImage();
            if (a) onChange([...ids, a.id], a);
          } catch (e) {
            showError(e);
          }
        }}
      >
        ＋ Фото / референс
      </button>
    </>
  );
}
