import type { PanelLayout } from "../../shared/model";
import { panelPathSchema } from "../../shared/panelEngineSchema";
import { curvedPanelPath } from "../pages/panelPath";
export function PanelPathEditor({
  panel,
  onChange,
}: {
  panel: PanelLayout;
  onChange: (patch: Partial<PanelLayout>) => void;
}) {
  if (panel.shape !== "path" || !panel.path) return null;
  const path = panel.path;
  return (
    <details>
      <summary>Кривая граница</summary>
      <p className="muted small">
        Координаты и управляющие точки в процентах панели. Изменяется маска,
        исходное изображение сохраняется.
      </p>
      {path.map((c, i) => (
        <div key={i} className="field-grid">
          {Object.entries(c)
            .filter(([key]) => key !== "op")
            .map(([key, value]) => (
              <label key={key}>
                {i + 1} · {c.op} · {key}
                <input
                  aria-label={`Кривая ${i + 1}: ${key}`}
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={Number(value) * 100}
                  onChange={(e) => {
                    if (!Number.isFinite(e.target.valueAsNumber)) return;
                    onChange({
                      path: panelPathSchema.parse(
                        path.map((p, index) =>
                          index === i
                            ? {
                                ...p,
                                [key]: Math.max(
                                  0,
                                  Math.min(1, e.target.valueAsNumber / 100),
                                ),
                              }
                            : p,
                        ),
                      ),
                    });
                  }}
                />
              </label>
            ))}
        </div>
      ))}
      <button onClick={() => onChange({ path: curvedPanelPath() })}>
        Сбросить кривую границу
      </button>
    </details>
  );
}
