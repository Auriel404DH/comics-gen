import { useEffect, useState } from "react";
import type { Asset, Project } from "../shared/model";
import { uid } from "../shared/model";
import {
  useProject,
  setProject,
  changeProject,
  showError,
  flushProject,
  clearError,
} from "../features/projects/projectStore";
import { StyleTextDefaults } from "../features/styles/StyleTextDefaults";
import { StyleLibrary } from "../features/styles/StyleLibrary";
import { ScriptEditor } from "../features/script/ScriptEditor";
import { ImportScriptDialog } from "../features/script/ImportScriptDialog";
import { PromptPanel } from "../features/prompts/PromptPanel";
import {
  buildPrompt,
  buildStyleTestPrompt,
  selectReferences,
} from "../features/prompts/buildPrompt";
import { ReferenceEditor } from "../features/frames/ReferenceEditor";
import { exportScript } from "../features/script/exportScript";
import {
  addPage,
  addFrame,
  moveFrame,
  reorderPages,
} from "../features/pages/pageCommands";
import { SceneCanvas } from "../features/editor/SceneCanvas";
import { EditorProperties } from "../features/editor/EditorProperties";
import { addVariant } from "../features/frames/variantCommands";
import { layoutPage } from "../features/pages/geometry";
import { ExportDialog } from "../features/export/ExportDialog";
import {
  trashEntity,
  restoreEntity,
  purgeTrash,
} from "../features/projects/trashCommands";

type View = "editor" | "script" | "styles" | "trash";
export function App() {
  const { project: p, error, saveState } = useProject();
  const [view, setView] = useState<View>("editor"),
    [pageId, setPageId] = useState<string>(),
    [frameId, setFrameId] = useState<string>(),
    [textId, setTextId] = useState<string>(),
    [dialog, setDialog] = useState<
      "import" | "prompt" | "scenario" | "export" | null
    >(null),
    [busy, setBusy] = useState(false);
  useEffect(() => window.comics.onBeforeClose(flushProject), []);
  useEffect(() => {
    if (p && !p.pages.some((s) => s.id === pageId)) {
      setPageId(p.pages[0]?.id);
      setFrameId(p.pages[0]?.frameIds[0]);
      setTextId(undefined);
    }
    if (frameId && !p?.frames[frameId]) {
      setFrameId(undefined);
      setTextId(undefined);
    }
    if (frameId && p?.frames[frameId]) {
      const owner = p.pages.find((s) => s.frameIds.includes(frameId));
      if (owner && owner.id !== pageId) setPageId(owner.id);
    }
  }, [p?.id, p?.pages, pageId, frameId]);
  const page = p?.pages.find((s) => s.id === pageId);
  function select(frame: string, text?: string) {
    setFrameId(frame);
    setTextId(text);
  }
  async function action(work: () => Promise<void>) {
    setBusy(true);
    try {
      await work();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }
  function create() {
    void action(async () => {
      await flushProject();
      const next = await window.comics.createProject();
      if (next) {
        setProject(next);
        setView("script");
      }
    });
  }
  function open(archive = false) {
    void action(async () => {
      await flushProject();
      const next = await (archive
        ? window.comics.openArchive()
        : window.comics.openProject());
      if (next) {
        setProject(next);
        setView("editor");
        setPageId(next.pages[0]?.id);
      }
    });
  }
  function exportScenario() {
    if (!p) return;
    void action(async () => {
      let doc = exportScript(p);
      await flushProject();
      const next = structuredClone(p);
      next.exchange.revision++;
      doc = exportScript(next);
      const saved = await window.comics.saveText(
        "scenario.comic.json",
        JSON.stringify(doc, null, 2),
      );
      if (saved) {
        changeProject((q) => {
          if (q.revision !== p.revision)
            throw Error(
              "Проект изменился во время экспорта. Экспортируйте сценарий заново.",
            );
          q.exchange.revision = next.exchange.revision;
          q.exchange.lastExported = structuredClone(doc);
          return q;
        });
        await flushProject();
      }
    });
  }
  async function dropped(e: React.DragEvent) {
    e.preventDefault();
    let targetId = frameId;
    const canvas = document.querySelector(
      '[aria-label="Страница комикса"] canvas',
    );
    if (p && page && canvas) {
      const bounds = canvas.getBoundingClientRect();
      const x = ((e.clientX - bounds.left) * 1080) / bounds.width,
        y = ((e.clientY - bounds.top) * 1920) / bounds.height;
      for (const [id, r] of layoutPage(page))
        if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height)
          targetId = id;
    }
    if (!p || !targetId) {
      showError("Сначала выберите кадр");
      return;
    }
    const file = e.dataTransfer.files[0];
    if (!file) return;
    await action(async () => {
      const a = await window.comics.importImage({
        name: file.name,
        bytes: new Uint8Array(await file.arrayBuffer()),
      });
      if (a) {
        changeProject((q) => addVariant(q, targetId!, a));
        select(targetId!);
      }
    });
  }
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-icon">C</span>
          <strong>
            COMIC<span>STUDIO</span>
          </strong>
        </div>
        <div className="breadcrumbs">
          Мастерская <span>/</span> {p?.story.title ?? "Новый комикс"}
        </div>
        <span className="status">
          <i />
          {busy ? "Выполняется…" : saveState || "Локальная мастерская"}
        </span>
        <button disabled={busy} onClick={() => open()}>
          Открыть
        </button>
        <button disabled={busy} onClick={() => open(true)}>
          Из архива
        </button>
        {p && (
          <button
            disabled={busy}
            onClick={() =>
              action(async () => {
                await flushProject();
                await window.comics.saveArchive();
              })
            }
          >
            Сохранить архив
          </button>
        )}
      </header>
      <div className="workspace">
        <nav className="sidebar" aria-label="Страницы и кадры">
          <div className="section-label">ПРОЕКТ</div>
          {(
            [
              ["editor", "▦ Редактор"],
              ["script", "≡ Сценарий"],
              ["styles", "◈ Библиотека стилей"],
              ["trash", `♲ Корзина${p ? ` · ${p.trash.length}` : ""}`],
            ] as const
          ).map(([id, title]) => (
            <button
              key={id}
              className={`nav-item ${view === id ? "active" : ""}`}
              disabled={!p && id !== "styles"}
              onClick={() => setView(id)}
            >
              {title}
            </button>
          ))}
          <div className="divider" />
          <div className="section-label">СТРАНИЦЫ</div>
          {p?.pages.map((s, pi) => (
            <div key={s.id}>
              <button
                className={`page-item ${pageId === s.id ? "selected" : ""}`}
                onClick={() => {
                  setPageId(s.id);
                  setFrameId(s.frameIds[0]);
                  setTextId(undefined);
                  setView("editor");
                }}
              >
                Страница {pi + 1}{" "}
                <span className="small">· {s.frameIds.length} кадров</span>
              </button>
              {pageId === s.id && (
                <>
                  <div className="row">
                    <button
                      aria-label="Страницу вверх"
                      disabled={!pi}
                      onClick={() =>
                        changeProject((q) => {
                          const ids = q.pages.map((s) => s.id);
                          [ids[pi - 1], ids[pi]] = [ids[pi], ids[pi - 1]];
                          return reorderPages(q, ids);
                        })
                      }
                    >
                      ↑
                    </button>
                    <button
                      aria-label="Страницу вниз"
                      disabled={pi === p.pages.length - 1}
                      onClick={() =>
                        changeProject((q) => {
                          const ids = q.pages.map((s) => s.id);
                          [ids[pi], ids[pi + 1]] = [ids[pi + 1], ids[pi]];
                          return reorderPages(q, ids);
                        })
                      }
                    >
                      ↓
                    </button>
                    <button
                      className="danger"
                      onClick={() =>
                        changeProject((q) => trashEntity(q, "page", s.id))
                      }
                    >
                      В корзину
                    </button>
                  </div>
                  {s.frameIds.map((id, fi) => (
                    <div key={id}>
                      <button
                        className={`frame-item ${frameId === id ? "selected" : ""}`}
                        onClick={() => {
                          select(id);
                          setView("editor");
                        }}
                      >
                        Кадр {fi + 1} {p.frames[id].activeVariantId ? "●" : "○"}
                      </button>
                      {frameId === id && (
                        <div className="row" style={{ marginLeft: 16 }}>
                          <button
                            aria-label="Кадр вверх"
                            disabled={!fi}
                            onClick={() =>
                              changeProject((q) =>
                                moveFrame(q, id, s.id, fi - 1),
                              )
                            }
                          >
                            ↑
                          </button>
                          <button
                            aria-label="Кадр вниз"
                            disabled={fi === s.frameIds.length - 1}
                            onClick={() =>
                              changeProject((q) =>
                                moveFrame(q, id, s.id, fi + 1),
                              )
                            }
                          >
                            ↓
                          </button>
                          <button
                            className="danger"
                            aria-label="Удалить кадр"
                            onClick={() =>
                              changeProject((q) => trashEntity(q, "frame", id))
                            }
                          >
                            ×
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  <button
                    className="frame-item"
                    disabled={s.frameIds.length >= 8}
                    onClick={() =>
                      changeProject((q) => addFrame(q, s.id, s.frameIds.length))
                    }
                  >
                    ＋ Кадр
                  </button>
                </>
              )}
            </div>
          ))}
          {p && (
            <button
              className="page-item"
              onClick={() => changeProject((q) => addPage(q, q.pages.length))}
            >
              ＋ Страница
            </button>
          )}
          <div className="divider" />
          <button onClick={create} disabled={busy}>
            ＋ Новый проект
          </button>
          {p && (
            <div className="info-card">
              <span>СТИЛЬ ИСТОРИИ</span>
              <h4>{p.style.name}</h4>
              <p>
                {p.styleLocked ? "Зафиксирован" : "Можно изменить до импорта"}
              </p>
            </div>
          )}
        </nav>
        <main
          className="canvas-area"
          onDragOver={(e) => e.preventDefault()}
          onDrop={dropped}
        >
          <div className="workspace-toolbar">
            <span>
              {
                {
                  editor: "Редактор страницы",
                  script: "Сценарий и контекст",
                  styles: "Библиотека стилей",
                  trash: "Корзина проекта",
                }[view]
              }
            </span>
            <div className="toolbar-group">
              {p && (
                <>
                  <button onClick={() => setDialog("import")}>
                    Импорт сценария
                  </button>
                  <button onClick={exportScenario}>Сценарий для ChatGPT</button>
                  <button
                    className="primary"
                    disabled={!p.pages.length}
                    onClick={() => setDialog("export")}
                  >
                    Экспорт PNG
                  </button>
                </>
              )}
            </div>
          </div>
          {error && (
            <div role="alert" className="error">
              {error}
              <button
                onClick={clearError}
                style={{ float: "right", padding: "0 6px" }}
              >
                ×
              </button>
            </div>
          )}
          {view === "styles" ? (
            <StyleLibrary
              locked={p?.styleLocked ?? true}
              onSelect={() => setView("script")}
            />
          ) : !p ? (
            <div className="empty-state">
              <span className="eyebrow">ВАША СЛЕДУЮЩАЯ ИСТОРИЯ</span>
              <h1>
                От идеи —<br />к первому кадру.
              </h1>
              <p>
                Выберите стиль, придумайте сюжет
                <br />и создайте комикс вместе с ChatGPT.
              </p>
              <button className="primary" onClick={create}>
                ＋ Создать комикс
              </button>
              <div className="empty-caption">СТИЛЬ → ИСТОРИЯ → КАДР</div>
            </div>
          ) : view === "script" ? (
            <ScriptEditor project={p} />
          ) : view === "trash" ? (
            <div className="form-area">
              <h1>Корзина</h1>
              <p className="muted">
                Удалённые страницы, кадры и варианты сохраняются до ручной
                очистки.
              </p>
              {p.trash.map((t) => (
                <div className="card" key={t.id} style={{ marginBottom: 12 }}>
                  <h3>
                    {
                      { page: "Страница", frame: "Кадр", variant: "Вариант" }[
                        t.kind
                      ]
                    }{" "}
                    ·{" "}
                    {t.page?.id.slice(0, 8) ||
                      t.frame?.id.slice(0, 8) ||
                      t.variant?.id.slice(0, 8)}
                  </h3>
                  <div className="row">
                    <button
                      onClick={() =>
                        changeProject((q) => restoreEntity(q, t.id))
                      }
                    >
                      Восстановить
                    </button>
                    {t.kind === "frame" && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value)
                            changeProject((q) =>
                              restoreEntity(q, t.id, {
                                pageId: e.target.value,
                                index: 0,
                              }),
                            );
                        }}
                      >
                        <option value="">Восстановить на страницу…</option>
                        {p.pages
                          .filter((s) => s.frameIds.length < 8)
                          .map((s, i) => (
                            <option key={s.id} value={s.id}>
                              Страница {p.pages.indexOf(s) + 1}
                            </option>
                          ))}
                      </select>
                    )}
                    <button
                      className="danger"
                      onClick={() => {
                        if (
                          window.confirm(
                            "Окончательно удалить? Восстановление будет невозможно.",
                          )
                        )
                          changeProject((q) => purgeTrash(q, [t.id]));
                      }}
                    >
                      Удалить навсегда
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : page ? (
            <div className="stage-wrap">
              <SceneCanvas
                project={p}
                pageId={page.id}
                frameId={frameId}
                textId={textId}
                onSelect={select}
              />
            </div>
          ) : (
            <div className="empty-state">
              <span className="eyebrow">НАЧНЁМ С СЮЖЕТА</span>
              <h1>
                История ждёт
                <br />
                первую страницу.
              </h1>
              <p>
                Введите идею в сценарии и подготовьте
                <br />
                запрос для ChatGPT.
              </p>
              <button className="primary" onClick={() => setDialog("scenario")}>
                Подготовить запрос сценария
              </button>
              <button
                style={{ marginLeft: 10 }}
                onClick={() => changeProject((q) => addPage(q, 0))}
              >
                Добавить страницу вручную
              </button>
            </div>
          )}
          <footer className="canvas-footer">
            <span>
              Один чат — один комикс ·{" "}
              {p?.styleLocked
                ? "Стиль зафиксирован"
                : "Выберите стиль до импорта"}
            </span>
            <span>9:16 · 1080 × 1920</span>
          </footer>
        </main>
        <aside className="properties" aria-label="Настройки">
          {p && view === "editor" ? (
            <EditorProperties
              project={p}
              pageId={pageId}
              frameId={frameId}
              textId={textId}
              onSelect={select}
              onPrompt={() => setDialog("prompt")}
            />
          ) : p && view === "script" ? (
            <>
              <div className="section-label">СТИЛЬ И ЗАПРОСЫ</div>
              <h3>{p.style.name}</h3>
              <label>Визуальный стиль · English</label>
              <textarea
                disabled={p.styleLocked}
                value={p.style.description}
                onChange={(e) =>
                  changeProject((q) => {
                    if (!q.styleLocked) q.style.description = e.target.value;
                    return q;
                  })
                }
              />
              <label>Название стиля</label>
              <input
                disabled={p.styleLocked}
                value={p.style.name}
                onChange={(e) =>
                  changeProject((q) => {
                    if (!q.styleLocked) q.style.name = e.target.value;
                    return q;
                  })
                }
              />
              <button
                style={{ marginTop: 10 }}
                disabled={p.styleLocked}
                onClick={() => setView("styles")}
              >
                Выбрать из библиотеки
              </button>
              <StyleTextDefaults
                style={p.style}
                disabled={p.styleLocked}
                onChange={(style) =>
                  changeProject((q) => {
                    if (!q.styleLocked) q.style = style;
                    return q;
                  })
                }
              />
              <label>Примеры стиля</label>
              <ReferenceEditor
                disabled={p.styleLocked}
                project={p}
                ids={p.style.exampleAssetIds}
                onChange={(ids, a) =>
                  changeProject((q) => {
                    if (q.styleLocked) return q;
                    if (a) q.assets[a.id] = a;
                    q.style.exampleAssetIds = ids;
                    return q;
                  })
                }
              />
              <div className="stack" style={{ marginTop: 15 }}>
                <button
                  onClick={() =>
                    action(async () => {
                      await flushProject();
                      await window.comics.saveStyle(p.style);
                    })
                  }
                >
                  Сохранить стиль в библиотеку
                </button>
                <button
                  onClick={() =>
                    window.comics
                      .copyText(buildStyleTestPrompt(p.style))
                      .catch(showError)
                  }
                >
                  Копировать тестовый запрос стиля
                </button>
                <button
                  className="primary"
                  onClick={() => setDialog("scenario")}
                >
                  Запрос сценария
                </button>
                <button
                  disabled={!p.pages.length}
                  onClick={() =>
                    action(async () => {
                      await flushProject();
                      const packets = p.pages
                        .flatMap((s) => s.frameIds)
                        .map((id) => {
                          const f = p.frames[id],
                            c = f.prompt.config,
                            refs =
                              c?.referenceIds ??
                              (f.referenceIds.length
                                ? f.referenceIds
                                : selectReferences(p, id)),
                            current = f.variants.find(
                              (v) => v.id === f.activeVariantId,
                            )?.assetId;
                          if (f.prompt.text && f.prompt.sourceRevision < 0)
                            throw Error(
                              "Есть устаревшие промпты. Проверьте и подтвердите их в соответствующих кадрах.",
                            );
                          return {
                            text:
                              f.prompt.text ||
                              buildPrompt(
                                p,
                                id,
                                c?.mode ?? "initial",
                                c?.notes ?? "",
                                refs,
                              ),
                            refs: [
                              ...(c?.mode === "refine" && current
                                ? [current]
                                : []),
                              ...refs.filter((r) => r !== current),
                            ],
                          };
                        });
                      await window.comics.saveBundle(
                        packets
                          .map((packet, i) => `PANEL ${i + 1}\n${packet.text}`)
                          .join("\n\n---\n\n"),
                        [...new Set(packets.flatMap((packet) => packet.refs))],
                      );
                    })
                  }
                >
                  Пакет всей истории
                </button>
              </div>
              <label>Общие референсы</label>
              <ReferenceEditor
                project={p}
                ids={p.story.assetIds}
                onChange={(ids, a) =>
                  changeProject((q) => {
                    if (a) q.assets[a.id] = a;
                    q.story.assetIds = ids;
                    return q;
                  })
                }
              />
              <p className="muted">
                Все запросы отправляются вручную в чат этой истории.
              </p>
            </>
          ) : (
            <>
              <div className="section-label">МАСТЕРСКАЯ</div>
              <h3>Один чат — одна история</h3>
              <p className="muted">
                Сценарий и изображения создаются в ChatGPT. Здесь они
                превращаются в комикс.
              </p>
              <div className="info-card">
                <span>01 → 02 → 03</span>
                <h4>Стиль. История. Кадр.</h4>
                <p>
                  Ваши картинки, тексты и все варианты хранятся на компьютере.
                </p>
              </div>
            </>
          )}
        </aside>
      </div>
      {p && dialog === "import" && (
        <ImportScriptDialog project={p} onClose={() => setDialog(null)} />
      )}{" "}
      {p && (dialog === "prompt" || dialog === "scenario") && (
        <PromptPanel
          key={`${dialog}-${frameId}`}
          project={p}
          frameId={dialog === "prompt" ? frameId : undefined}
          onClose={() => setDialog(null)}
        />
      )}{" "}
      {p && dialog === "export" && (
        <ExportDialog
          project={p}
          pageId={pageId}
          frameId={frameId}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
