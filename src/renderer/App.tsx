import { WizardWorkspace } from "../features/wizard/WizardWorkspace";
import { ProjectHome } from "../features/projects/ProjectHome";
import { ProjectSaves } from "../features/projects/ProjectSaves";
import { useEffect, useState } from "react";
import {
  useProject,
  setProject,
  changeProject,
  showError,
  flushProject,
  clearError,
} from "../features/projects/projectStore";
import { StyleLibrary } from "../features/styles/StyleLibrary";
import { ScriptEditor } from "../features/script/ScriptEditor";
import { ImportScriptDialog } from "../features/script/ImportScriptDialog";
import { PromptPanel } from "../features/prompts/PromptPanel";
import { exportScript } from "../features/script/exportScript";
import { addPage } from "../features/pages/pageCommands";
import { SceneCanvas } from "../features/editor/SceneCanvas";
import { EditorProperties } from "../features/editor/EditorProperties";
import { addVariant } from "../features/frames/variantCommands";
import { hitPanel } from "../features/pages/panelLayout";
import { ExportDialog } from "../features/export/ExportDialog";
import { LoopExportDialog } from "../features/export/LoopExportDialog";
import { ProjectSidebar, type View } from "./ProjectSidebar";
import { ProjectTrash } from "../features/projects/ProjectTrash";
import { ScriptProperties } from "../features/script/ScriptProperties";

export function App() {
  const { project: p, error, saveState } = useProject();
  const [home, setHome] = useState(true);
  const [saves, setSaves] = useState(false);
  const [wizard, setWizard] = useState(true);
  const [view, setView] = useState<View>("editor"),
    [pageId, setPageId] = useState<string>(),
    [frameId, setFrameId] = useState<string>(),
    [textId, setTextId] = useState<string>(),
    [dialog, setDialog] = useState<
      "import" | "prompt" | "scenario" | "export" | "loop-export" | null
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
        setHome(false);
        setWizard(true);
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
        setHome(false);
        setWizard(true);
        setProject(next);
        setView("editor");
        setPageId(next.pages[0]?.id);
      }
    });
  }
  function returnHome() {
    void action(async () => {
      await flushProject();
      setProject(null);
      setHome(true);
    });
  }
  function saveArchive() {
    void action(async () => {
      await flushProject();
      await window.comics.saveArchive();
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
      targetId = hitPanel(page, x, y);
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
  if (home)
    return (
      <ProjectHome
        busy={busy}
        error={error}
        onCreate={create}
        onOpen={() => open()}
        run={action}
        onContinue={(root) =>
          void action(async () => {
            await flushProject();
            const next = await window.comics.openRecentProject(root);
            setProject(next);
            setView("editor");
            setWizard(true);
            setHome(false);
          })
        }
      />
    );
  return (
    <>
      {wizard && p ? (
        <WizardWorkspace
          key={p.id}
          project={p}
          pageId={pageId}
          frameId={frameId}
          textId={textId}
          saveState={saveState}
          busy={busy}
          error={error}
          onClearError={clearError}
          onSelect={select}
          onPage={(id) => {
            setPageId(id);
            setFrameId(p.pages.find((page) => page.id === id)?.frameIds[0]);
            setTextId(undefined);
          }}
          onDrop={dropped}
          actions={{
            home: returnHome,
            open: () => open(),
            openArchive: () => open(true),
            saves: () => setSaves(true),
            archive: saveArchive,
            import: () => setDialog("import"),
            scenario: () => setDialog("scenario"),
            prompt: () => setDialog("prompt"),
            export: () => setDialog("export"),
            loopExport: () => setDialog("loop-export"),
            exportScenario,
            workbench: (next = "editor") => {
              setView(next);
              setWizard(false);
            },
            run: action,
          }}
        />
      ) : (
        <div className="app-shell">
          <header className="topbar">
            <button onClick={() => setWizard(true)}>Мастер</button>
            <button disabled={busy} onClick={returnHome}>
              Главная
            </button>
            {p && (
              <button disabled={busy} onClick={() => setSaves(true)}>
                Сохранения
              </button>
            )}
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
              <button disabled={busy} onClick={saveArchive}>
                Сохранить архив
              </button>
            )}
          </header>
          <div className="workspace">
            <ProjectSidebar
              project={p}
              pageId={pageId}
              frameId={frameId}
              view={view}
              onView={setView}
              busy={busy}
              onCreate={create}
              onPage={(id) => {
                setPageId(id);
                setFrameId(
                  p?.pages.find((page) => page.id === id)?.frameIds[0],
                );
                setTextId(undefined);
                setView("editor");
              }}
              onFrame={(id) => {
                select(id);
                setView("editor");
              }}
            />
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
                      <button onClick={exportScenario}>
                        Сценарий для ChatGPT
                      </button>
                      <button
                        className="primary"
                        disabled={!p.pages.length}
                        onClick={() => setDialog("export")}
                      >
                        Экспорт PNG
                      </button>
                      <button
                        disabled={!frameId || !pageId}
                        onClick={() => setDialog("loop-export")}
                      >
                        Экспорт цикла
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
                <ProjectTrash project={p} />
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
                  <button
                    className="primary"
                    onClick={() => setDialog("scenario")}
                  >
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
                <ScriptProperties
                  project={p}
                  run={action}
                  onChooseStyle={() => setView("styles")}
                  onScenario={() => setDialog("scenario")}
                />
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
                      Ваши картинки, тексты и все варианты хранятся на
                      компьютере.
                    </p>
                  </div>
                </>
              )}
            </aside>
          </div>
        </div>
      )}
      {p && saves && (
        <ProjectSaves project={p} onClose={() => setSaves(false)} />
      )}
      {p && dialog === "import" && (
        <ImportScriptDialog
          project={p}
          onProjectOpened={() => setView("editor")}
          onClose={() => setDialog(null)}
        />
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
      {p && frameId && pageId && dialog === "loop-export" && (
        <LoopExportDialog
          project={p}
          frameId={frameId}
          pageId={pageId}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
