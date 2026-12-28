import type { Project, PanelLayout } from "../../shared/model";
import { changeProject } from "../projects/projectStore";
import { setPanelLocked } from "../pages/layoutLocks";
import { PolygonPointsEditor } from "./PolygonPointsEditor";
import { BorderControls } from "./BorderControls";
import { PanelPathEditor } from "./PanelPathEditor";
import { curvedPanelPath } from "../pages/panelPath";
import {
  panelAppearance,
  updatePanel,
  movePanelLayer,
  insetPanel,
} from "../pages/panelLayout";
export function PanelControls({
  project,
  pageId,
  frameId,
}: {
  project: Project;
  pageId: string;
  frameId: string;
}) {
  const page = project.pages.find((s) => s.id === pageId)!;
  const layout = panelAppearance(page, frameId);
  const patch = (value: Partial<PanelLayout>) =>
    changeProject((q) => updatePanel(q, pageId, frameId, value));
  return (
    <section className="panel-controls">
      <label>
        <input
          type="checkbox"
          checked={page.lockedFrameIds?.includes(frameId) ?? false}
          onChange={(e) =>
            changeProject((q) =>
              setPanelLocked(q, pageId, frameId, e.target.checked),
            )
          }
        />
        Зафиксировать при подборе разметки
      </label>
      <label>Форма кадра</label>
      <select
        aria-label="Форма кадра"
        value={layout.shape}
        onChange={(e) =>
          patch({
            shape: e.target.value as PanelLayout["shape"],
            ...(e.target.value === "path" && !layout.path
              ? { path: curvedPanelPath() }
              : {}),
          })
        }
      >
        <option value="rectangle">Прямоугольник</option>
        <option value="slant">Косые края</option>
        <option value="ellipse">Овал</option>
        <option value="polygon">Срезы и неровный контур</option>
        <option value="path">Кривая панель</option>
      </select>
      <label>Назначение панели в разметке</label>
      <select
        aria-label="Назначение панели в разметке"
        value={layout.role ?? "base"}
        onChange={(e) => patch({ role: e.target.value as PanelLayout["role"] })}
      >
        <option value="base">Основная область</option>
        <option value="inset">Вставка внутри сцены</option>
        <option value="overlay">Намеренное перекрытие</option>
      </select>
      <PolygonPointsEditor panel={layout} onChange={patch} />
      <PanelPathEditor panel={layout} onChange={patch} />
      <label>
        Отступ Safe Area · %
        <input
          aria-label="Отступ Safe Area"
          type="number"
          min={0}
          max={40}
          value={(layout.safeInset ?? 0.08) * 100}
          onChange={(e) => {
            if (Number.isFinite(e.target.valueAsNumber))
              patch({
                safeInset: Math.max(
                  0,
                  Math.min(0.4, e.target.valueAsNumber / 100),
                ),
              });
          }}
        />
      </label>
      <div className="field-grid">
        {(["x", "y", "width", "height"] as const).map((key) => (
          <div key={key}>
            <label>
              {
                {
                  x: "Положение X",
                  y: "Положение Y",
                  width: "Ширина",
                  height: "Высота",
                }[key]
              }
            </label>
            <input
              aria-label={`Кадр: ${key}`}
              type="number"
              min={key === "width" || key === "height" ? 60 : 0}
              max={key === "x" || key === "width" ? 1080 : 1920}
              value={Math.round(layout[key])}
              onChange={(e) => patch({ [key]: Number(e.target.value) })}
            />
          </div>
        ))}
      </div>
      <div className="field-grid">
        <div>
          <label>Толщина рамки</label>
          <input
            aria-label="Толщина рамки"
            type="number"
            min={0}
            max={40}
            value={layout.borderWidth}
            onChange={(e) =>
              patch({
                borderWidth: Math.max(0, Math.min(40, Number(e.target.value))),
              })
            }
          />
        </div>
        <div>
          <label>Цвет рамки</label>
          <input
            aria-label="Цвет рамки"
            type="color"
            value={layout.borderColor}
            onChange={(e) => patch({ borderColor: e.target.value })}
          />
        </div>
      </div>
      <label>Слой кадра</label>
      <BorderControls panel={layout} onChange={patch} />
      <div className="panel-layer-buttons">
        {(
          [
            ["back", "На задний план"],
            ["down", "На слой ниже"],
            ["up", "На слой выше"],
            ["front", "На передний план"],
          ] as const
        ).map(([direction, label]) => (
          <button
            key={direction}
            onClick={() =>
              changeProject((q) =>
                movePanelLayer(q, pageId, frameId, direction),
              )
            }
          >
            {label}
          </button>
        ))}
      </div>
      <button
        disabled={page.frameIds.length < 2}
        onClick={() => changeProject((q) => insetPanel(q, pageId, frameId))}
      >
        Маленький кадр поверх другого
      </button>
      <p className="muted small">
        Порядок слоёв не меняет порядок чтения кадров. Положение и форма
        сохраняются с проектом.
      </p>
    </section>
  );
}
