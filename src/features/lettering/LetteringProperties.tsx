import type { Project, Lettering, TextStyle } from "../../shared/model";
import { changeProject } from "../projects/projectStore";
export function LetteringProperties({
  project: p,
  frameId,
  textId,
}: {
  project: Project;
  frameId: string;
  textId: string;
}) {
  const f = p.frames[frameId],
    v = f.variants.find((v) => v.id === f.activeVariantId),
    t = v?.lettering.find((t) => t.id === textId);
  if (!t) return null;
  function patch(update: (t: Lettering) => void) {
    changeProject((q) => {
      const f = q.frames[frameId];
      update(
        f.variants
          .find((v) => v.id === f.activeVariantId)!
          .lettering.find((t) => t.id === textId)!,
      );
      return q;
    });
  }
  return (
    <>
      <label>Текст · English</label>
      <textarea
        value={t.text}
        onChange={(e) =>
          patch((t) => {
            t.text = e.target.value;
          })
        }
      />
      <label>Шрифт</label>
      <select
        value={t.style.fontId}
        onChange={(e) =>
          patch((t) => {
            t.style.fontId = e.target.value;
          })
        }
      >
        <option value="comic-sans">Comic Neue</option>
        <option value="Arial">Arial</option>
        <option value="Georgia">Georgia</option>
      </select>
      <div className="field-grid">
        {(
          [
            ["fontSize", "Размер"],
            ["outlineWidth", "Обводка"],
            ["borderWidth", "Рамка"],
          ] as const
        ).map(([key, title]) => (
          <div key={key}>
            <label>{title}</label>
            <input
              type="number"
              min={key === "fontSize" ? 1 : 0}
              max={key === "fontSize" ? 400 : 30}
              value={t.style[key]}
              onChange={(e) =>
                patch((t) => {
                  t.style[key] = Math.max(
                    key === "fontSize" ? 1 : 0,
                    Math.min(
                      key === "fontSize" ? 400 : 30,
                      Number(e.target.value),
                    ),
                  );
                })
              }
            />
          </div>
        ))}
        {(
          [
            ["color", "Цвет текста"],
            ["outlineColor", "Цвет обводки"],
            ["background", "Фон"],
            ["borderColor", "Цвет рамки"],
          ] as const
        ).map(([key, title]) => (
          <div key={key}>
            <label>{title}</label>
            <input
              type="color"
              className="color-input"
              value={t.style[key] === "transparent" ? "#ffffff" : t.style[key]}
              onChange={(e) =>
                patch((t) => {
                  t.style[key] = e.target.value;
                })
              }
            />
          </div>
        ))}
      </div>
      <label>Выравнивание</label>
      <select
        value={t.style.align}
        onChange={(e) =>
          patch((t) => {
            t.style.align = e.target.value as TextStyle["align"];
          })
        }
      >
        <option value="left">Слева</option>
        <option value="center">По центру</option>
        <option value="right">Справа</option>
      </select>
      <div className="field-grid">
        {(["x", "y", "width", "height"] as const).map((key) => (
          <div key={key}>
            <label>
              {{ x: "X", y: "Y", width: "Ширина", height: "Высота" }[key]} · %
            </label>
            <input
              type="number"
              min={key === "width" || key === "height" ? 1 : 0}
              max={100}
              value={Math.round(t.rect[key] * 100)}
              onChange={(e) =>
                patch((t) => {
                  t.rect[key] = Math.max(
                    key === "width" || key === "height" ? 0.01 : 0,
                    Math.min(1, Number(e.target.value) / 100),
                  );
                })
              }
            />
          </div>
        ))}
      </div>
      <button
        style={{ marginTop: 12 }}
        onClick={() =>
          changeProject((q) => {
            const f = q.frames[frameId],
              v = f.variants.find((v) => v.id === f.activeVariantId)!,
              t = v.lettering.find((t) => t.id === textId)!;
            const original = f.texts.find((x) => x.id === t.sourceTextId);
            if (original) original.text = t.text;
            return q;
          })
        }
      >
        Перенести текст в сценарий
      </button>
    </>
  );
}
