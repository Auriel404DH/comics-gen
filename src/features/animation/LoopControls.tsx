import type { Frame } from "../../shared/model";
import { uid } from "../../shared/model";
import type { FrameLoop, LoopEffect } from "../../shared/loopSchema";
import { changeProject } from "../projects/projectStore";
const names = {
  dust: "Пыль",
  rain: "Дождь",
  snow: "Снег",
  smoke: "Дым",
  light: "Мерцание света",
  sway: "Покачивание слоя",
  breathe: "Дыхание слоя",
};
export function LoopControls({ frame: f }: { frame: Frame }) {
  const frameId = f.id;
  const v = f.variants.find((v) => v.id === f.activeVariantId);
  const loop = f.loop ?? { enabled: false, duration: 4, effects: [] };
  const update = (patch: Partial<FrameLoop>) =>
    changeProject((p) => {
      p.frames[frameId].loop = { ...loop, ...patch };
      return p;
    });
  const effect = (id: string, patch: Partial<LoopEffect>) =>
    update({
      effects: loop.effects.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
  return (
    <details>
      <summary>Зацикленное оживление</summary>
      <p className="muted small">
        Эффекты не изменяют оригинал. Для движения объекта импортируйте
        подготовленный прозрачный элемент. Автоматического выделения и
        восстановления фона нет.
      </p>
      <label>
        <input
          type="checkbox"
          checked={loop.enabled}
          onChange={(e) => update({ enabled: e.target.checked })}
        />
        Включить оживление
      </label>
      <label>
        Длительность цикла, сек
        <input
          aria-label="Длительность цикла"
          type="number"
          min={0}
          step="any"
          value={loop.duration}
          onChange={(e) => {
            const n = e.target.valueAsNumber;
            if (Number.isFinite(n) && n > 0) update({ duration: n });
          }}
        />
      </label>
      <button
        disabled={!v || loop.effects.length >= 16}
        onClick={() =>
          update({
            effects: [
              ...loop.effects,
              {
                id: uid(),
                kind: "dust",
                enabled: true,
                intensity: 0.25,
                cycles: 1,
                phase: 0,
                seed: 1,
                variantId: v!.id,
                region: { x: 0, y: 0, width: 1, height: 1 },
              },
            ],
          })
        }
      >
        Добавить эффект
      </button>
      {loop.effects.map((e, i) => {
        const layerMotion = e.kind === "sway" || e.kind === "breathe";
        return (
          <section key={e.id}>
            <h4>Эффект {i + 1}</h4>
            {e.variantId !== v?.id && (
              <p className="warning">
                Вариант изменился. Проверьте привязку эффекта.
              </p>
            )}
            <label>
              <input
                type="checkbox"
                checked={e.enabled}
                onChange={(event) =>
                  effect(e.id, { enabled: event.target.checked })
                }
              />
              Эффект включён
            </label>
            <select
              aria-label={`Тип эффекта ${i + 1}`}
              value={e.kind}
              onChange={(event) =>
                effect(e.id, { kind: event.target.value as LoopEffect["kind"] })
              }
            >
              {Object.entries(names).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <label>
              Интенсивность
              <select
                aria-label={`Уровень интенсивности ${i + 1}`}
                value={
                  [0.25, 0.5, 1].includes(e.intensity) ? e.intensity : "custom"
                }
                onChange={(event) =>
                  effect(e.id, { intensity: Number(event.target.value) })
                }
              >
                <option value="custom" disabled>
                  Своя
                </option>
                <option value={0.25}>Слабая</option>
                <option value={0.5}>Средняя</option>
                <option value={1}>Сильная</option>
              </select>
              <input
                aria-label={`Интенсивность ${i + 1}`}
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={e.intensity}
                onChange={(event) =>
                  effect(e.id, { intensity: Number(event.target.value) })
                }
              />
            </label>
            <label>
              Повторов движения за цикл
              <input
                aria-label={`Скорость ${i + 1}`}
                type="number"
                min={1}
                max={12}
                value={e.cycles}
                onChange={(event) => {
                  const n = event.target.valueAsNumber;
                  if (Number.isInteger(n) && n >= 1 && n <= 12)
                    effect(e.id, { cycles: n });
                }}
              />
            </label>
            {layerMotion && (
              <label>
                Подготовленный слой
                <select
                  aria-label={`Слой эффекта ${i + 1}`}
                  value={e.elementId ?? ""}
                  onChange={(event) =>
                    effect(e.id, { elementId: event.target.value || undefined })
                  }
                >
                  <option value="">Не выбран</option>
                  {v?.elements?.map((item, index) => (
                    <option key={item.id} value={item.id}>
                      Элемент {index + 1}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {layerMotion &&
              !v?.elements?.some((item) => item.id === e.elementId) && (
                <p className="warning">
                  Для этого движения выберите существующий прозрачный элемент.
                </p>
              )}
            {!layerMotion &&
              (["x", "y", "width", "height"] as const).map((key) => (
                <label key={key}>
                  Область {key}
                  <input
                    aria-label={`Область ${i + 1}: ${key}`}
                    type="number"
                    min={0}
                    max={1}
                    step={0.05}
                    value={e.region[key]}
                    onChange={(event) => {
                      const region = {
                        ...e.region,
                        [key]: event.target.valueAsNumber,
                      };
                      if (
                        Object.values(region).every(Number.isFinite) &&
                        region.x >= 0 &&
                        region.y >= 0 &&
                        region.width > 0 &&
                        region.height > 0 &&
                        region.x + region.width <= 1 &&
                        region.y + region.height <= 1
                      )
                        effect(e.id, { region });
                    }}
                  />
                </label>
              ))}
            {!layerMotion && e.kind !== "light" && (
              <button
                onClick={() => effect(e.id, { seed: (e.seed + 1) >>> 0 })}
              >
                Другой рисунок эффекта {i + 1}
              </button>
            )}
            <button
              disabled={!v}
              onClick={() => effect(e.id, { variantId: v!.id })}
            >
              Привязать к текущему варианту {i + 1}
            </button>
            <button
              onClick={() =>
                update({
                  effects: loop.effects.filter((item) => item.id !== e.id),
                })
              }
            >
              Удалить эффект {i + 1}
            </button>
          </section>
        );
      })}
    </details>
  );
}
