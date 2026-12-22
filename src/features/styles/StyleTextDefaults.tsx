import type { Style, TextKind } from "../../shared/model";
export function StyleTextDefaults({
  style,
  onChange,
  disabled = false,
}: {
  style: Style;
  onChange: (style: Style) => void;
  disabled?: boolean;
}) {
  return (
    <details style={{ margin: "18px 0" }}>
      <summary>Оформление текста по умолчанию</summary>
      {(["dialogue", "caption", "sfx"] as TextKind[]).map((kind) => {
        const t = style.letteringDefaults[kind];
        function patch(key: string, value: unknown) {
          const next = structuredClone(style);
          Object.assign(next.letteringDefaults[kind], { [key]: value });
          onChange(next);
        }
        return (
          <div className="text-element" key={kind}>
            <h4>
              {
                {
                  dialogue: "Реплики",
                  caption: "Рассказчик",
                  sfx: "Звуковые эффекты",
                }[kind]
              }
            </h4>
            <label>Шрифт</label>
            <select
              disabled={disabled}
              value={t.fontId}
              onChange={(e) => patch("fontId", e.target.value)}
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
                    disabled={disabled}
                    type="number"
                    min={key === "fontSize" ? 1 : 0}
                    max={key === "fontSize" ? 400 : 30}
                    value={t[key]}
                    onChange={(e) =>
                      patch(
                        key,
                        Math.max(
                          key === "fontSize" ? 1 : 0,
                          Math.min(
                            key === "fontSize" ? 400 : 30,
                            Number(e.target.value),
                          ),
                        ),
                      )
                    }
                  />
                </div>
              ))}
              {(
                [
                  ["color", "Текст"],
                  ["outlineColor", "Обводка"],
                  ["background", "Фон"],
                  ["borderColor", "Рамка"],
                ] as const
              ).map(([key, title]) => (
                <div key={key}>
                  <label>{title}</label>
                  <input
                    disabled={disabled}
                    type="color"
                    value={t[key] === "transparent" ? "#ffffff" : t[key]}
                    onChange={(e) => patch(key, e.target.value)}
                  />
                </div>
              ))}
            </div>
            <label>Выравнивание</label>
            <select
              disabled={disabled}
              value={t.align}
              onChange={(e) => patch("align", e.target.value)}
            >
              <option value="left">Слева</option>
              <option value="center">По центру</option>
              <option value="right">Справа</option>
            </select>
          </div>
        );
      })}
    </details>
  );
}
