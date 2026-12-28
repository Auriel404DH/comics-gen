import { LayoutSuggestions } from "./LayoutSuggestions";
import { LoopControls } from "../animation/LoopControls";
import { PanelControls } from "./PanelControls";
import type { Project, Variant } from "../../shared/model";
import { moveFrame, applyTemplate } from "../pages/pageCommands";
import {
  changeProject,
  showError,
  flushProject,
} from "../projects/projectStore";
import { addVariant, setActiveVariant } from "../frames/variantCommands";
import { trashEntity } from "../projects/trashCommands";
import { LetteringProperties } from "../lettering/LetteringProperties";
import { uid } from "../../shared/model";
import { layoutLettering } from "../lettering/layoutLettering";
import { layoutPage } from "../pages/geometry";
import { VariantGenerationInfo } from "../frames/VariantGenerationInfo";
import { updateCrop } from "../frames/cropCommands";
import { CropReview } from "../frames/CropReview";
import { PanelElements } from "../frames/PanelElements";
export function EditorProperties({
  project: p,
  pageId,
  frameId,
  textId,
  onSelect,
  onPrompt,
}: {
  project: Project;
  pageId?: string;
  frameId?: string;
  textId?: string;
  onSelect: (frame: string, text?: string) => void;
  onPrompt: () => void;
}) {
  const page = p.pages.find((s) => s.id === pageId),
    f = frameId ? p.frames[frameId] : undefined,
    v = f?.variants.find((v) => v.id === f.activeVariantId);
  function crop(patch: Partial<Variant["crop"]>) {
    changeProject((q) => updateCrop(q, frameId!, patch));
  }
  async function importImage() {
    try {
      const a = await window.comics.importImage();
      if (a) changeProject((q) => addVariant(q, frameId!, a));
    } catch (e) {
      showError(e);
    }
  }
  return (
    <>
      <div className="section-label">НАСТРОЙКИ</div>
      {!page ? (
        <p className="muted">Выберите страницу или создайте новую.</p>
      ) : (
        <>
          <h3>Страница {p.pages.indexOf(page) + 1}</h3>
          <LayoutSuggestions key={page.id} project={p} pageId={page.id} />
          {page.layoutNeedsAdaptation && (
            <div className="warning" role="status">
              <p>
                Состав страницы изменился. Новые кадры могут перекрывать старые.
                Подберите разметку или проверьте расположение вручную.
              </p>
              <button
                onClick={() =>
                  changeProject((q) => {
                    delete q.pages.find((s) => s.id === page.id)!
                      .layoutNeedsAdaptation;
                    return q;
                  })
                }
              >
                Разметка проверена
              </button>
            </div>
          )}
          <details className="manual-layout">
            <summary>Настроить страницу вручную</summary>
            <label>Шаблон · {page.frameIds.length} кадров</label>
            <select
              value={page.templateId}
              onChange={(e) =>
                changeProject((q) => applyTemplate(q, page.id, e.target.value))
              }
            >
              <option value={`grid-${page.frameIds.length}`}>
                Равномерная сетка
              </option>
              {page.frameIds.length >= 3 && (
                <option value={`hero-${page.frameIds.length}`}>
                  Крупный первый кадр
                </option>
              )}
              <option value={`cinema-${page.frameIds.length}`}>
                Широкие полосы
              </option>
              {page.frameIds.length >= 3 && (
                <option value={`focus-${page.frameIds.length}`}>
                  Крупный кадр слева
                </option>
              )}
              {page.frameIds.length >= 2 && (
                <option value={`inset-${page.frameIds.length}`}>
                  Кадр-вставка поверх большого
                </option>
              )}
              <option value="custom">Свободная композиция</option>
            </select>
            <div className="field-grid">
              <div>
                <label>Фон</label>
                <input
                  type="color"
                  className="color-input"
                  value={page.background}
                  onChange={(e) =>
                    changeProject((q) => {
                      q.pages.find((s) => s.id === page.id)!.background =
                        e.target.value;
                      return q;
                    })
                  }
                />
              </div>
              {(["margin", "gutter"] as const).map((key) => (
                <div key={key}>
                  <label>{key === "margin" ? "Поля" : "Промежутки"}</label>
                  <input
                    type="number"
                    min={0}
                    max={key === "margin" ? 150 : 80}
                    value={page[key]}
                    onChange={(e) =>
                      changeProject((q) => {
                        q.pages.find((s) => s.id === page.id)![key] = Math.max(
                          0,
                          Math.min(
                            key === "margin" ? 150 : 80,
                            Number(e.target.value),
                          ),
                        );
                        return q;
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </details>
        </>
      )}
      {f && (
        <>
          <div className="divider" />
          <h3>Кадр {page?.frameIds.indexOf(f.id)! + 1}</h3>
          {page && (
            <details className="manual-layout">
              <summary>Форма, размер и слои кадра</summary>
              <PanelControls project={p} pageId={page.id} frameId={f.id} />
            </details>
          )}
          <p className="muted">
            {f.action || "Опишите действие в разделе «Сценарий»"}
          </p>
          <div className="stack">
            <LoopControls frame={f} />
            <button className="primary" onClick={onPrompt}>
              Запрос для ChatGPT
            </button>
            <button onClick={importImage}>＋ Добавить картинку</button>
          </div>
          <label>Перенести на страницу</label>
          <select
            value={pageId}
            onChange={(e) =>
              changeProject((q) =>
                moveFrame(
                  q,
                  f.id,
                  e.target.value,
                  q.pages.find((s) => s.id === e.target.value)!.frameIds.length,
                ),
              )
            }
          >
            {p.pages.map((s, i) => (
              <option
                key={s.id}
                value={s.id}
                disabled={s.id !== pageId && s.frameIds.length >= 8}
              >
                Страница {i + 1}
              </option>
            ))}
          </select>
          <label>Варианты · {f.variants.length}</label>
          <div className="variant-list">
            {f.variants.map((variant, i) => (
              <button
                key={variant.id}
                className={variant.id === f.activeVariantId ? "selected" : ""}
                onClick={() => {
                  changeProject((q) => setActiveVariant(q, f.id, variant.id));
                  onSelect(f.id);
                }}
              >
                Вариант {i + 1}
              </button>
            ))}
          </div>
          {v && (
            <>
              <VariantGenerationInfo frameId={f.id} variant={v} />
              <CropReview project={p} frameId={f.id} />
              <PanelElements project={p} frameId={f.id} />
              <label>Масштаб · {v.crop.scale.toFixed(2)}×</label>
              <input
                type="range"
                min={1}
                max={5}
                step={0.02}
                value={v.crop.scale}
                onChange={(e) => crop({ scale: Number(e.target.value) })}
              />
              <div className="field-grid">
                {(["offsetX", "offsetY"] as const).map((key) => (
                  <div key={key}>
                    <label>{key === "offsetX" ? "Сдвиг X" : "Сдвиг Y"}</label>
                    <input
                      type="number"
                      value={Math.round(v.crop[key])}
                      onChange={(e) => crop({ [key]: Number(e.target.value) })}
                    />
                  </div>
                ))}
              </div>
              <div className="row" style={{ marginTop: 8 }}>
                <button
                  onClick={() => crop({ scale: 1, offsetX: 0, offsetY: 0 })}
                >
                  Сброс обрезки
                </button>
                <button
                  onClick={async () => {
                    try {
                      await flushProject();
                      await window.comics.saveOriginal(v.assetId);
                    } catch (e) {
                      showError(e);
                    }
                  }}
                >
                  Оригинал
                </button>
              </div>
              <button
                className="danger"
                style={{ marginTop: 10 }}
                onClick={() => {
                  changeProject((q) => trashEntity(q, "variant", v.id));
                  onSelect(f.id);
                }}
              >
                Убрать вариант в корзину
              </button>
              <div className="divider" />
              <label>Текстовые элементы</label>
              {v.lettering.map((t, i) => (
                <button
                  className={`page-item ${t.id === textId ? "selected" : ""}`}
                  key={t.id}
                  onClick={() => onSelect(f.id, t.id)}
                >
                  {
                    { dialogue: "Реплика", caption: "Рассказчик", sfx: "Звук" }[
                      t.kind
                    ]
                  }{" "}
                  {i + 1}: {t.text.slice(0, 22)}
                </button>
              ))}
              <div className="toolbar-group">
                {(["dialogue", "caption", "sfx"] as const).map((kind) => (
                  <button
                    key={kind}
                    onClick={() =>
                      changeProject((q) => {
                        const f = q.frames[frameId!],
                          v = f.variants.find(
                            (v) => v.id === f.activeVariantId,
                          )!;
                        const rect = layoutPage(page!).get(f.id)!;
                        v.lettering.push(
                          ...layoutLettering(
                            [
                              {
                                id: uid(),
                                kind,
                                text: kind === "sfx" ? "BOOM" : "Text",
                              },
                            ],
                            q.style,
                            rect,
                          ).map((t) => ({ ...t, sourceTextId: undefined })),
                        );
                        return q;
                      })
                    }
                  >
                    ＋{" "}
                    {
                      { dialogue: "Реплика", caption: "Подпись", sfx: "Звук" }[
                        kind
                      ]
                    }
                  </button>
                ))}
              </div>
              {textId && (
                <>
                  <LetteringProperties
                    project={p}
                    frameId={f.id}
                    textId={textId}
                  />
                  <button
                    className="danger"
                    style={{ marginTop: 10 }}
                    onClick={() => {
                      changeProject((q) => {
                        const ff = q.frames[f.id],
                          vv = ff.variants.find(
                            (v) => v.id === ff.activeVariantId,
                          )!;
                        vv.lettering = vv.lettering.filter(
                          (t) => t.id !== textId,
                        );
                        return q;
                      });
                      onSelect(f.id);
                    }}
                  >
                    Удалить элемент
                  </button>
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
