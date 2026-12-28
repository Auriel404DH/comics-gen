import { panelContour, panelCenter } from "../pages/panelContour";
import { useMemo, useState } from "react";
import type { Project, LayoutPreset } from "../../shared/model";
import {
  changeProject,
  flushProject,
  showError,
} from "../projects/projectStore";
import {
  suggestLayouts,
  captureLayout,
  applyLayout,
} from "../pages/suggestLayouts";
import { restorePreviousLayout } from "../pages/layoutHistory";
import { LayoutWarnings } from "./LayoutWarnings";
function Miniature({ preset }: { preset: LayoutPreset }) {
  const ordered = preset.panels
    .map((panel, i) => ({ panel, i }))
    .sort((a, b) => a.panel.zIndex - b.panel.zIndex);
  return (
    <svg
      viewBox="0 0 1080 1920"
      className="layout-miniature"
      role="img"
      aria-label={`Разметка: ${preset.panels.length} кадров`}
    >
      <rect width={1080} height={1920} fill={preset.background} />
      {ordered.map(({ panel: r, i }) => (
        <g key={i}>
          {r.shape === "ellipse" ? (
            <ellipse
              cx={r.x + r.width * panelCenter(r).x}
              cy={r.y + r.height * panelCenter(r).y}
              rx={r.width / 2}
              ry={r.height / 2}
              fill="#69706b"
              stroke={r.borderWidth ? r.borderColor : preset.background}
              strokeWidth={Math.max(3, r.borderWidth)}
            />
          ) : panelContour(r) ? (
            <polygon
              points={panelContour(r)!
                .map((p) => `${r.x + p.x * r.width},${r.y + p.y * r.height}`)
                .join(" ")}
              fill="#69706b"
              stroke={r.borderWidth ? r.borderColor : preset.background}
              strokeWidth={Math.max(3, r.borderWidth)}
            />
          ) : (
            <rect
              x={r.x}
              y={r.y}
              width={r.width}
              height={r.height}
              fill="#69706b"
              stroke={r.borderWidth ? r.borderColor : preset.background}
              strokeWidth={Math.max(3, r.borderWidth)}
            />
          )}
          <text
            x={r.x + r.width * panelCenter(r).x}
            y={r.y + r.height * panelCenter(r).y}
            fill="#eff5e9"
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={Math.min(90, r.height * 0.3)}
          >
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
export function LayoutSuggestions({
  project,
  pageId,
}: {
  project: Project;
  pageId: string;
}) {
  const page = project.pages.find((s) => s.id === pageId)!;
  const [open, setOpen] = useState(false),
    [batch, setBatch] = useState(page.layoutGeneration?.seed ?? 0),
    [saved, setSaved] = useState<LayoutPreset[]>([]),
    [tab, setTab] = useState<"suggested" | "saved">("suggested"),
    [name, setName] = useState(""),
    [error, setError] = useState(""),
    [decorated, setDecorated] = useState(true),
    [busy, setBusy] = useState(false);
  const suggestions = useMemo(
    () => (open ? suggestLayouts(project, pageId, batch, decorated) : []),
    [open, project, pageId, batch, decorated],
  );
  const merged = [
    ...new Map(
      [...(project.layoutPresets ?? []), ...saved].map((p) => [p.id, p]),
    ).values(),
  ];
  async function show() {
    setOpen(true);
    setError("");
    setTab("suggested");
    try {
      setSaved(await window.comics.listLayoutPresets());
    } catch (e) {
      setError(String(e));
    }
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      const preset = captureLayout(project, pageId, name);
      const validated = await window.comics.saveLayoutPreset(preset);
      if (
        !changeProject((p) => {
          p.layoutPresets = [
            ...(p.layoutPresets ?? []).filter((s) => s.id !== validated.id),
            validated,
          ];
          return p;
        })
      )
        throw Error("Не удалось сохранить сетку в проекте");
      await flushProject();
      setSaved(await window.comics.listLayoutPresets());
      setName("");
      setTab("saved");
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="layout-suggestions">
      <button
        className="primary"
        disabled={!page.frameIds.length}
        onClick={() => void show()}
      >
        Подобрать разметку
      </button>
      <p className="muted small">
        {page.layoutGeneration?.name ??
          "Варианты по ролям кадров, пропорциям, темпу и репликам"}
      </p>
      <LayoutWarnings page={page} />
      <button
        disabled={
          !page.layoutHistory?.some(
            (h) => JSON.stringify(h.frameIds) === JSON.stringify(page.frameIds),
          )
        }
        onClick={() => changeProject((p) => restorePreviousLayout(p, pageId))}
      >
        Вернуть предыдущую разметку
      </button>
      {open && (
        <div className="modal-backdrop">
          <section
            className="modal layout-gallery"
            role="dialog"
            aria-modal="true"
            aria-label="Варианты разметки"
          >
            <header className="layout-gallery-heading">
              <div>
                <h2>Разметка по сценарию</h2>
                <p className="muted">
                  Выберите вариант, чтобы применить его к этой странице. Кадры и
                  изображения сохранятся.
                </p>
              </div>
              <button disabled={busy} onClick={() => setOpen(false)}>
                Закрыть
              </button>
            </header>
            <div className="row">
              <button
                disabled={busy}
                className={tab === "suggested" ? "primary" : ""}
                onClick={() => setTab("suggested")}
              >
                Предложения
              </button>
              <button
                disabled={busy}
                className={tab === "saved" ? "primary" : ""}
                onClick={() => setTab("saved")}
              >
                Сохранённые
              </button>
              {tab === "suggested" && (
                <button
                  disabled={
                    busy ||
                    page.frameIds.every((id) =>
                      page.lockedFrameIds?.includes(id),
                    )
                  }
                  onClick={() => setBatch((value) => value + 1)}
                >
                  Ещё варианты
                </button>
              )}
            </div>
            {tab === "suggested" && (
              <label>
                <input
                  type="checkbox"
                  checked={!decorated}
                  onChange={(e) => setDecorated(!e.target.checked)}
                />
                Простая разметка без вставок и перекрытий
              </label>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <p className="muted small">
              {tab === "suggested"
                ? "Роли, важность и пропорции берутся из сценария. Неизвестные характеристики остаются нейтральными. Покрытие и видимость проверяются до показа."
                : `Сетки для ${page.frameIds.length} кадров. Можно использовать в других комиксах.`}
            </p>
            {tab === "suggested" &&
              page.lockedFrameIds?.some((id) => page.frameIds.includes(id)) && (
                <p className="muted small">
                  Зафиксированные кадры сохраняют положение и форму. Если
                  свободную область нельзя безопасно разделить, снимите часть
                  фиксаций.
                </p>
              )}
            {tab === "suggested" && !suggestions.length && (
              <p role="status">
                Нет корректных вариантов при текущих ограничениях. Уменьшите
                поля или промежутки либо снимите фиксацию кадров.
              </p>
            )}
            <div className="layout-cards">
              {(tab === "suggested"
                ? suggestions
                : merged.filter((p) => p.panels.length === page.frameIds.length)
              ).map((preset, i) => (
                <button
                  disabled={busy}
                  key={preset.id}
                  className="layout-choice"
                  onClick={() => {
                    if (changeProject((p) => applyLayout(p, pageId, preset)))
                      setOpen(false);
                  }}
                >
                  <Miniature preset={preset} />
                  <strong>
                    {tab === "suggested" && i === 0 ? "Рекомендуем · " : ""}
                    {preset.name}
                  </strong>
                  {"reason" in preset && (
                    <span className="small muted">{String(preset.reason)}</span>
                  )}
                </button>
              ))}
            </div>
            {tab === "saved" &&
              !merged.some((p) => p.panels.length === page.frameIds.length) && (
                <p className="muted">
                  Для такого числа кадров сохранённых сеток пока нет.
                </p>
              )}
            <details className="layout-save">
              <summary>Сохранить текущую сетку</summary>
              <p className="muted">
                Сохраняется разметка, которая сейчас применена к странице.
              </p>
              <div className="row">
                <input
                  aria-label="Название сетки"
                  maxLength={100}
                  placeholder="Моя сетка"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <button
                  disabled={busy || !name.trim()}
                  onClick={() => void save()}
                >
                  Сохранить сетку
                </button>
              </div>
            </details>
          </section>
        </div>
      )}
    </section>
  );
}
