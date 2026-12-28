import type { Project } from "../../shared/model";
import type { PromptConfig } from "../../shared/promptSchema";
import { availableCorrections } from "./promptCorrections";

export function PromptControls({
  project,
  config,
  onChange,
}: {
  project: Project;
  config: PromptConfig;
  onChange: (config: PromptConfig) => void;
}) {
  const patch = (change: Partial<PromptConfig>) =>
    onChange({ ...config, ...change });
  return (
    <>
      <label>Режим генерации</label>
      <select
        aria-label="Режим генерации"
        value={config.mode}
        onChange={(e) =>
          patch({ mode: e.target.value as PromptConfig["mode"] })
        }
      >
        <option value="initial">Создать кадр</option>
        <option value="refine">Доработать текущую картинку</option>
        <option value="fresh">Сгенерировать с нуля</option>
      </select>
      <label>Детализация запроса</label>
      <select
        aria-label="Детализация запроса"
        value={config.detail ?? "compact"}
        onChange={(e) =>
          patch({ detail: e.target.value as PromptConfig["detail"] })
        }
      >
        <option value="compact">Compact · ориентир 55–75 слов</option>
        <option value="balanced">Balanced · ориентир 80–150 слов</option>
        <option value="full-context">
          Full Context · самостоятельный кадр
        </option>
      </select>
      <label>Имена в визуальном запросе</label>
      <select
        aria-label="Имена в визуальном запросе"
        value={config.includeNames ? "names" : "visual"}
        onChange={(e) => patch({ includeNames: e.target.value === "names" })}
      >
        <option value="visual">Только внешность</option>
        <option value="names">Имя и внешность</option>
      </select>
      <label>Пожелания · English</label>
      <textarea
        aria-label="Пожелания"
        value={config.notes}
        onChange={(e) => patch({ notes: e.target.value })}
      />
      {config.mode === "refine" && (
        <>
          <label>Что сохранить · English</label>
          <textarea
            aria-label="Что сохранить"
            value={config.preserve ?? ""}
            onChange={(e) => patch({ preserve: e.target.value })}
          />
          <details>
            <summary>Типовые исправления</summary>
            {availableCorrections(project.style).map((fix) => (
              <label className="row" key={fix.id}>
                <input
                  type="checkbox"
                  style={{ width: 16 }}
                  checked={config.corrections?.includes(fix.id) ?? false}
                  onChange={(e) =>
                    patch({
                      corrections: e.target.checked
                        ? [...(config.corrections ?? []), fix.id]
                        : config.corrections?.filter((id) => id !== fix.id),
                    })
                  }
                />
                {fix.label}
              </label>
            ))}
          </details>
        </>
      )}
    </>
  );
}
