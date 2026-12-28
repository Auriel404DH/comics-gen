import type { PanelLayout } from "../../shared/model";
import { panelContour } from "../pages/panelContour";
export function PolygonPointsEditor({
  panel,
  onChange,
}: {
  panel: PanelLayout;
  onChange: (patch: Partial<PanelLayout>) => void;
}) {
  if (panel.shape !== "polygon") return null;
  const points = panelContour(panel)!;
  return (
    <details>
      <summary>Точки контура</summary>
      <p className="muted small">
        Координаты в процентах ширины и высоты панели. После правки общей
        границы проверьте соседний кадр.
      </p>
      {points.map((point, index) => (
        <div className="field-grid" key={index}>
          {(["x", "y"] as const).map((axis) => (
            <label key={axis}>
              Точка {index + 1}: {axis.toUpperCase()}
              <input
                aria-label={`Точка ${index + 1}: ${axis.toUpperCase()}`}
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={Number((point[axis] * 100).toFixed(2))}
                onChange={(e) => {
                  const value = e.target.valueAsNumber;
                  if (!Number.isFinite(value)) return;
                  onChange({
                    points: points.map((p, i) =>
                      i === index
                        ? {
                            ...p,
                            [axis]: Math.max(0, Math.min(1, value / 100)),
                          }
                        : p,
                    ),
                  });
                }}
              />
            </label>
          ))}
        </div>
      ))}
    </details>
  );
}
