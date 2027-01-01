import type { Asset, Project, Visual } from "../../shared/model";
import {
  newTextLayer,
  textKinds,
  textLayerLayout,
  visibleTextLayers,
  fitTextLayer,
  type PageLettering,
  type TextLayer,
} from "../../shared/pageLettering";
import type { Run } from "../setup/Setup";
import { flushProject } from "../projects/projectStore";
import { importScriptLettering } from "../../shared/scriptLettering";
import { TextSpeakerFields } from "./TextSpeakerFields";

export function PageTextControls({
  page,
  asset,
  selectedId,
  onSelect,
  onChange,
  pageId,
  run,
  project,
  visual,
  onAccent,
}: {
  page: PageLettering;
  asset?: Asset;
  selectedId?: string;
  onSelect: (id: string) => void;
  onChange: (page: PageLettering) => void;
  pageId: string;
  run: Run;
  project: Project;
  visual: Visual;
  onAccent: (id: string, color: string) => void;
}) {
  const layers = page.textLayers ?? [];
  const selected = layers.find((layer) => layer.id === selectedId) ?? layers[0];
  const update = (patch: Partial<TextLayer>) =>
    onChange({
      ...page,
      textMode: patch.rendering === "embedded" ? "mixed" : page.textMode,
      textLayers: layers.map((layer) =>
        layer.id === selected.id ? { ...layer, ...patch } : layer,
      ),
    });
  const aspect = asset ? asset.height / asset.width : 1.6;
  const overflow = visibleTextLayers(page).some(
    (layer) => !textLayerLayout(layer, aspect).fits,
  );
  const move = (offset: number) => {
    const index = layers.findIndex((layer) => layer.id === selected.id);
    const destination = index + offset;
    if (destination < 0 || destination >= layers.length) return;
    const next = [...layers];
    [next[index], next[destination]] = [next[destination], next[index]];
    onChange({ ...page, textLayers: next });
  };
  return (
    <section className="property-section" aria-label="Текст и облачка">
      <h3>Текст и облачка</h3>
      <p className="muted small">
        Надписи принадлежат этой версии изображения. Текст, уже нарисованный на
        картинке, не удаляется. Для чистого слоя используйте страницу без
        надписей.
      </p>
      <label>
        Режим текста
        <select
          aria-label="Режим текста"
          value={page.textMode ?? "embedded"}
          onChange={(event) =>
            onChange({
              ...page,
              textMode: event.target.value as PageLettering["textMode"],
              textLayers:
                event.target.value === "overlay"
                  ? layers.map((layer) => ({ ...layer, rendering: "overlay" }))
                  : layers,
            })
          }
        >
          <option value="embedded">Текст уже на изображении</option>
          <option value="overlay">Отдельный текстовый слой</option>
          <option value="mixed">Смешанный: рисунок и слой</option>
        </select>
      </label>
      <button
        disabled={!project.script?.pages.some((page) => page.id === visual.id)}
        onClick={() =>
          void run(async () => onChange(importScriptLettering(project, visual)))
        }
      >
        Перенести текст из сценария
      </button>
      <p className="small muted">
        Начальная раскладка условная: проверьте кадры, порядок чтения и хвосты.
        В режиме отдельного слоя запрос оставляет место под текст и не просит
        рисовать его.
      </p>
      {page.textMode && page.textMode !== "embedded" && (
        <>
          <button
            disabled={layers.length >= 30}
            onClick={() => {
              const layer = newTextLayer(crypto.randomUUID());
              onChange({ ...page, textLayers: [...layers, layer] });
              onSelect(layer.id);
            }}
          >
            Добавить надпись
          </button>
          {!!layers.length && (
            <label>
              Надпись
              <select
                aria-label="Надпись"
                value={selected.id}
                onChange={(event) => onSelect(event.target.value)}
              >
                {layers.map((layer, index) => (
                  <option key={layer.id} value={layer.id}>
                    {index + 1}. {layer.text.slice(0, 30) || "Пустая надпись"}
                  </option>
                ))}
              </select>
            </label>
          )}
          {selected && (
            <>
              <TextSpeakerFields
                project={project}
                layer={selected}
                onChange={update}
                onAccent={onAccent}
              />
              <label>
                Текст надписи
                <textarea
                  aria-label="Текст надписи"
                  maxLength={1000}
                  value={selected.text}
                  onChange={(event) => update({ text: event.target.value })}
                />
              </label>
              <button onClick={() => update(fitTextLayer(selected, aspect))}>
                Подогнать шрифт под область
              </button>
              <label>
                Межстрочный интервал
                <input
                  type="number"
                  min={1}
                  max={2}
                  step={0.05}
                  value={selected.lineHeight ?? 1.25}
                  onChange={(event) =>
                    update({
                      lineHeight: Math.max(
                        1,
                        Math.min(2, Number(event.target.value)),
                      ),
                    })
                  }
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={!!selected.italic}
                  onChange={(event) => update({ italic: event.target.checked })}
                />{" "}
                Курсив
              </label>
              <p className="small muted">
                На экране шириной 360 px: шрифт около{" "}
                {(selected.fontSize * 0.36).toFixed(1)} px.
              </p>
              {selected.fontSize < 34 && (
                <p className="notice">
                  Для телефона текст мелкий. Увеличьте область и шрифт; ориентир
                  — от 12 px при ширине 360 px.
                </p>
              )}
              <label>
                Форма облачка
                <select
                  aria-label="Форма облачка"
                  value={selected.kind}
                  onChange={(event) =>
                    update({ kind: event.target.value as TextLayer["kind"] })
                  }
                >
                  {Object.entries(textKinds).map(([kind, title]) => (
                    <option key={kind} value={kind}>
                      {title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Шрифт
                <select
                  aria-label="Шрифт"
                  value={selected.font}
                  onChange={(event) =>
                    update({ font: event.target.value as TextLayer["font"] })
                  }
                >
                  {["Arial", "Georgia", "Courier New"].map((font) => (
                    <option key={font}>{font}</option>
                  ))}
                </select>
              </label>
              <label>
                Размер шрифта
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={selected.fontSize}
                  onChange={(event) =>
                    update({
                      fontSize: Math.max(
                        10,
                        Math.min(100, Number(event.target.value)),
                      ),
                    })
                  }
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={selected.bold}
                  onChange={(event) => update({ bold: event.target.checked })}
                />{" "}
                Жирный шрифт
              </label>
              <label>
                Выравнивание
                <select
                  aria-label="Выравнивание"
                  value={selected.align}
                  onChange={(event) =>
                    update({ align: event.target.value as TextLayer["align"] })
                  }
                >
                  <option value="left">Слева</option>
                  <option value="center">По центру</option>
                  <option value="right">Справа</option>
                </select>
              </label>
              <TextGeometry layer={selected} onChange={update} />
              <div className="row">
                {(
                  [
                    ["color", "Цвет текста"],
                    ["background", "Цвет подложки"],
                    ["border", "Цвет контура"],
                  ] as const
                ).map(([field, title]) => (
                  <label key={field}>
                    {title}
                    <input
                      type="color"
                      value={selected[field]}
                      onChange={(event) =>
                        update({ [field]: event.target.value })
                      }
                    />
                  </label>
                ))}
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={!!selected.hidden}
                  onChange={(event) => update({ hidden: event.target.checked })}
                />{" "}
                Скрыть надпись
              </label>
              <div className="row">
                <button
                  disabled={layers[0].id === selected.id}
                  onClick={() => move(-1)}
                >
                  На слой ниже
                </button>
                <button
                  disabled={layers.at(-1)!.id === selected.id}
                  onClick={() => move(1)}
                >
                  На слой выше
                </button>
                <button
                  onClick={() =>
                    onChange({
                      ...page,
                      textLayers: layers.filter(
                        (layer) => layer.id !== selected.id,
                      ),
                    })
                  }
                >
                  Удалить надпись
                </button>
              </div>
              <p className="small muted">
                Перемещайте надпись на изображении мышью или стрелками
                клавиатуры. Размер шрифта задан относительно ширины страницы.
              </p>
            </>
          )}
          {overflow && (
            <p className="error" role="alert">
              Текст не помещается. Увеличьте область или уменьшите шрифт.
              Экспорт заблокирован, чтобы не обрезать надпись.
            </p>
          )}
        </>
      )}
      <button
        disabled={
          !asset ||
          (!!page.textMode && page.textMode !== "embedded" && overflow)
        }
        onClick={() =>
          void run(async () => {
            await flushProject();
            await window.comics.exportPageImage(pageId);
          })
        }
      >
        Экспорт страницы PNG
      </button>
    </section>
  );
}

function TextGeometry({
  layer,
  onChange,
}: {
  layer: TextLayer;
  onChange: (patch: Partial<TextLayer>) => void;
}) {
  const labels = {
    x: "Слева, %",
    y: "Сверху, %",
    width: "Ширина, %",
    height: "Высота, %",
  };
  const set = (field: keyof TextLayer["region"], value: number) => {
    const region = { ...layer.region };
    const limits = {
      x: 1 - region.width,
      y: 1 - region.height,
      width: 1 - region.x,
      height: 1 - region.y,
    };
    region[field] = Math.max(
      field === "width" || field === "height" ? 0.03 : 0,
      Math.min(limits[field], value / 100),
    );
    onChange({ region });
  };
  return (
    <details>
      <summary>Положение, размер и хвост</summary>
      {Object.entries(labels).map(([field, title]) => (
        <label key={field}>
          {title}
          <input
            type="number"
            min={0}
            max={100}
            step={1}
            value={Math.round(layer.region[field as keyof typeof labels] * 100)}
            onChange={(event) =>
              set(field as keyof typeof labels, Number(event.target.value))
            }
          />
        </label>
      ))}
      {(
        [
          ["x", "Конец хвоста по горизонтали, %"],
          ["y", "Конец хвоста по вертикали, %"],
        ] as const
      ).map(([field, title]) => (
        <label key={field}>
          {title}
          <input
            type="number"
            min={0}
            max={100}
            value={Math.round((layer.tail?.[field] ?? 0.5) * 100)}
            onChange={(event) =>
              onChange({
                tail: {
                  x: layer.tail?.x ?? 0.5,
                  y: layer.tail?.y ?? 0.5,
                  [field]: Math.max(
                    0,
                    Math.min(1, Number(event.target.value) / 100),
                  ),
                },
              })
            }
          />
        </label>
      ))}
    </details>
  );
}
