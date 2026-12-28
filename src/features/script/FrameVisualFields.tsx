import {
  frameVisualSchema,
  type FrameVisual,
} from "../../shared/frameVisualSchema";

const choices = [
  [
    "narrativeImportance",
    "Повествовательная важность",
    [
      ["low", "Низкая"],
      ["medium", "Средняя"],
      ["high", "Высокая"],
    ],
  ],
  [
    "emotionalIntensity",
    "Эмоциональная интенсивность",
    [
      ["low", "Низкая"],
      ["medium", "Средняя"],
      ["high", "Высокая"],
    ],
  ],
  [
    "pacing",
    "Темп",
    [
      ["slow", "Медленный"],
      ["steady", "Ровный"],
      ["fast", "Быстрый"],
    ],
  ],
  [
    "panelRole",
    "Роль кадра",
    [
      ["establishing", "Знакомство с местом"],
      ["action", "Действие"],
      ["reaction", "Реакция"],
      ["detail", "Деталь"],
      ["dialogue", "Диалог"],
      ["transition", "Переход"],
      ["reveal", "Раскрытие"],
      ["atmospheric", "Атмосфера"],
      ["parallel-action", "Параллельное действие"],
    ],
  ],
] as const;

export function FrameVisualFields({
  frame,
  onChange,
}: {
  frame: FrameVisual;
  onChange: (patch: Partial<FrameVisual>) => void;
}) {
  return (
    <details>
      <summary>Визуальные характеристики кадра · необязательно</summary>
      <p className="muted">
        Не задано — без дополнительного указания. Значения задаются вручную или
        приходят из сценария; автоматического анализа текста нет. Предпочтения
        разметки сохраняются, но текущую геометрию не меняют.
      </p>
      <div className="field-grid">
        {choices.map(([key, title, options]) => (
          <label key={key}>
            {title}
            <select
              value={frame[key] ?? ""}
              onChange={(e) =>
                onChange({
                  [key]: e.target.value
                    ? frameVisualSchema.shape[key].parse(e.target.value)
                    : undefined,
                })
              }
            >
              <option value="">Не задано</option>
              {options.map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        ))}
        {(
          [
            ["shotType", "Крупность и вид · English"],
            ["cameraAngle", "Ракурс · English"],
          ] as const
        ).map(([key, title]) => (
          <label key={key}>
            {title}
            <input
              value={frame[key] ?? ""}
              onChange={(e) =>
                onChange({
                  [key]: e.target.value.trim() ? e.target.value : undefined,
                })
              }
            />
          </label>
        ))}
        <label>
          Предпочтительные пропорции · ширина / высота
          <input
            type="number"
            min="0.01"
            step="any"
            value={frame.preferredAspectRatio ?? ""}
            onChange={(e) => {
              if (!e.target.value)
                onChange({ preferredAspectRatio: undefined });
              else if (
                Number.isFinite(e.target.valueAsNumber) &&
                e.target.valueAsNumber > 0
              )
                onChange({ preferredAspectRatio: e.target.valueAsNumber });
            }}
          />
        </label>
        {(
          [
            ["insetSuitability", "Подходит для кадра-вставки"],
            ["overlapSuitability", "Подходит для перекрытия кадров"],
          ] as const
        ).map(([key, title]) => (
          <label key={key}>
            {title}
            <select
              value={frame[key] === undefined ? "" : String(frame[key])}
              onChange={(e) =>
                onChange({
                  [key]:
                    e.target.value === ""
                      ? undefined
                      : e.target.value === "true",
                })
              }
            >
              <option value="">Не задано</option>
              <option value="true">Да</option>
              <option value="false">Нет</option>
            </select>
          </label>
        ))}
      </div>
    </details>
  );
}
