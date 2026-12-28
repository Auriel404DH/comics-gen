import type { Project } from "../../shared/model";
import { addPanelElement, patchPanelElement } from "./elementCommands";
import { changeProject, showError } from "../projects/projectStore";
export function PanelElements({
  project: p,
  frameId,
}: {
  project: Project;
  frameId: string;
}) {
  const f = p.frames[frameId],
    v = f.variants.find((v) => v.id === f.activeVariantId);
  if (!v) return null;
  return (
    <details>
      <summary>Дополнительные прозрачные элементы</summary>
      <p className="muted small">
        Импортируйте готовый PNG/WebP с прозрачным фоном. Автоматического
        выделения объекта нет. Элементы принадлежат этому варианту; порядок
        панели определяет наложение на соседей.
      </p>
      <button
        onClick={async () => {
          try {
            const a = await window.comics.importImage();
            if (a) changeProject((q) => addPanelElement(q, frameId, a));
          } catch (e) {
            showError(e);
          }
        }}
      >
        Добавить PNG/WebP-элемент
      </button>
      {(v.elements ?? []).map((e, i) => (
        <section key={e.id}>
          <h4>Элемент {i + 1}</h4>
          {(["x", "y", "width", "height"] as const).map((key) => (
            <label key={key}>
              {key} · доля панели
              <input
                aria-label={`Элемент ${i + 1}: ${key}`}
                type="number"
                step={0.05}
                min={key === "x" || key === "y" ? -2 : 0.01}
                max={key === "x" || key === "y" ? 2 : 3}
                value={e.rect[key]}
                onChange={(event) => {
                  if (Number.isFinite(event.target.valueAsNumber))
                    changeProject((q) =>
                      patchPanelElement(q, frameId, e.id, {
                        rect: { ...e.rect, [key]: event.target.valueAsNumber },
                      }),
                    );
                }}
              />
            </label>
          ))}
          <label>
            Прозрачность элемента
            <input
              aria-label={`Элемент ${i + 1}: прозрачность`}
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={e.opacity}
              onChange={(event) =>
                changeProject((q) =>
                  patchPanelElement(q, frameId, e.id, {
                    opacity: Number(event.target.value),
                  }),
                )
              }
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={e.clipToPanel}
              onChange={(event) =>
                changeProject((q) =>
                  patchPanelElement(q, frameId, e.id, {
                    clipToPanel: event.target.checked,
                  }),
                )
              }
            />
            Обрезать элемент по панели
          </label>
          <button
            onClick={() =>
              changeProject((q) => patchPanelElement(q, frameId, e.id, null))
            }
          >
            Убрать элемент {i + 1}
          </button>
        </section>
      ))}
    </details>
  );
}
