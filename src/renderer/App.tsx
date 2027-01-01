import { ContextExportControls } from "../features/context/ContextExportControls";
import { ContextBrief } from "../features/context/ContextBrief";
import { ResourceLibrary } from "../features/library/ResourceLibrary";
import type { ResourceKind } from "../shared/resourceSchema";
import { useEffect, useState } from "react";
import { activeVersion, type Project } from "../shared/model";
import { ProjectHome } from "../features/projects/ProjectHome";
import {
  changeProject,
  clearError,
  flushProject,
  setProject,
  showError,
  useProject,
} from "../features/projects/projectStore";
import { Setup, type Run } from "../features/setup/Setup";
import { VisualWorkspace } from "../features/pages/VisualWorkspace";
import { ScriptStep, StyleStep } from "../features/setup/Setup";
import { includedPages } from "../features/pages/pageWorkflow";
import { ComicReader } from "../features/pages/ComicReader";
import { SeriesSettings } from "../features/projects/SeriesSettings";
import { CoverWorkspace } from "../features/pages/CoverWorkspace";
import { ProjectResources } from "../features/library/ProjectResources";
type View =
  | "info"
  | "script"
  | "characters"
  | "locations"
  | "pages"
  | "reader"
  | "video"
  | "cover";
const navigation: [View, string][] = [
  ["info", "Комикс"],
  ["script", "Сценарий"],
  ["characters", "Персонажи"],
  ["locations", "Локации"],
  ["pages", "Страницы"],
  ["cover", "Обложка"],
  ["reader", "Читать"],
  ["video", "Экспорт"],
];
function ProjectInfo({ p, run }: { p: Project; run: Run }) {
  return (
    <main className="setup-form project-info">
      <h1>О комиксе</h1>
      <SeriesSettings project={p} run={run} />
      <ProjectResources project={p} run={run} />
      <button
        onClick={() =>
          void run(async () => {
            await flushProject();
            await window.comics.exportPublicationImages();
          })
        }
      >
        Экспортировать PNG выпуска
      </button>
      <label>
        Название · English
        <input
          value={p.story.title}
          onChange={(e) =>
            changeProject((q) => {
              q.story.title = e.target.value;
              return q;
            })
          }
        />
      </label>
      <details>
        <summary>Выбрать или настроить стиль</summary>
        <StyleStep run={run} keepWorkspace />
      </details>
      <ContextBrief project={p} />
      <h2>Идея</h2>
      <p>{p.idea?.description ?? p.story.idea}</p>
      <h2>Стиль · {p.style.name}</h2>
      <p>{p.style.description}</p>
      {p.style.profile && (
        <details>
          <summary>Сохранённая спецификация</summary>
          <pre>{p.style.profile.specification}</pre>
        </details>
      )}
      <label>
        Общие правила генерации · English
        <textarea
          className="long-text"
          value={p.globalInstructions}
          onChange={(e) =>
            changeProject((q) => {
              q.globalInstructions = e.target.value;
              return q;
            })
          }
        />
      </label>
      <button
        disabled={
          p.library.status !== "completed" &&
          (!includedPages(p).length ||
            !includedPages(p).every((page) => activeVersion(page)?.approved))
        }
        onClick={() =>
          changeProject((q) => {
            q.library.status =
              q.library.status === "completed" ? "active" : "completed";
            return q;
          })
        }
      >
        {p.library.status === "completed"
          ? "Вернуть в работу"
          : "Завершить комикс"}
      </button>
    </main>
  );
}
function ScriptView({ p, run }: { p: Project; run: Run }) {
  if (!p.script)
    return (
      <ScriptStep
        p={p}
        run={run}
        onOpen={(root) =>
          void run(async () => {
            await flushProject();
            setProject(await window.comics.openRecentProject(root));
          })
        }
      />
    );
  return (
    <main className="setup-form">
      <h1>Сценарий · {p.script?.scenarioId}</h1>
      <p className="muted">
        Независим от стиля. Этот файл можно импортировать в новый комикс.
      </p>
      <div className="row">
        <button
          onClick={() =>
            void run(() =>
              window.comics.copyText(JSON.stringify(p.script, null, 2)),
            )
          }
        >
          Копировать JSON
        </button>
        <button
          onClick={() =>
            void run(async () => {
              await window.comics.saveText(
                `${p.script!.scenarioId}.comic.json`,
                JSON.stringify(p.script, null, 2),
              );
            })
          }
        >
          Сохранить .comic.json
        </button>
      </div>
      <pre>{JSON.stringify(p.script, null, 2)}</pre>
    </main>
  );
}
function Workspace({ p, view, run }: { p: Project; view: View; run: Run }) {
  if (view === "info") return <ProjectInfo p={p} run={run} />;
  if (view === "script") return <ScriptView p={p} run={run} />;
  if (view === "cover") return <CoverWorkspace p={p} run={run} />;
  if (view === "reader" || view === "video")
    return <ComicReader key={view} p={p} video={view === "video"} run={run} />;
  return <VisualWorkspace key={p.id + view} p={p} kind={view} run={run} />;
}

export function App() {
  const { project: p, error, saveState } = useProject();
  const [busy, setBusy] = useState(false),
    [view, setView] = useState<View>("pages"),
    [library, setLibrary] = useState<ResourceKind | null>(null);
  useEffect(
    () =>
      window.comics.onBeforeClose(async () => {
        await window.comics.cancelVideo();
        await flushProject();
      }),
    [],
  );
  async function run(work: () => Promise<void>) {
    clearError();
    setBusy(true);
    try {
      await work();
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }
  function open(root?: string) {
    void run(async () => {
      await flushProject();
      const next = root
        ? await window.comics.openRecentProject(root)
        : await window.comics.openProject();
      if (next) {
        setProject(next);
        setView("pages");
      }
    });
  }
  const home = () =>
    void run(async () => {
      await flushProject();
      setProject(null);
    });
  if (library)
    return (
      <ResourceLibrary
        key={library}
        kind={library}
        busy={busy}
        error={error}
        project={p}
        run={run}
        onBack={() => setLibrary(null)}
        onSwitch={setLibrary}
      />
    );
  if (!p)
    return (
      <ProjectHome
        busy={busy}
        onLibrary={setLibrary}
        error={error}
        onCreate={() =>
          void run(async () => {
            await flushProject();
            const next = await window.comics.createProject();
            if (next) {
              setProject(next);
              setView("pages");
            }
          })
        }
        onOpen={() => open()}
        onContinue={open}
        run={run}
      />
    );
  return (
    <div className="studio">
      <header className="studio-header">
        <button disabled={busy} onClick={home}>
          Мои комиксы
        </button>
        <button disabled={busy} onClick={() => setLibrary("style")}>
          Библиотека стилей
        </button>
        <button disabled={busy} onClick={() => setLibrary("character")}>
          Библиотека персонажей
        </button>
        <button disabled={busy} onClick={() => setLibrary("solution")}>
          Библиотека визуальных решений
        </button>
        <ContextExportControls busy={busy} run={run} />
        <span className="brand">Comic Studio</span>
        <strong>{p.story.title}</strong>
        <span className="save-state" role="status">
          {busy ? "Выполняется…" : saveState}
        </span>
        <button
          disabled={busy}
          onClick={() => void run(() => window.comics.revealProject())}
        >
          Открыть папку
        </button>
      </header>
      {error && (
        <div role="alert" className="error">
          {error}
          <button onClick={clearError} aria-label="Закрыть сообщение об ошибке">
            ×
          </button>
        </div>
      )}
      {p.setup !== "ready" ? (
        <fieldset disabled={busy} className="workspace-fieldset">
          <Setup key={`${p.id}-${p.setup}`} p={p} run={run} onOpen={open} />
        </fieldset>
      ) : (
        <>
          <nav className="studio-nav" aria-label="Работа над комиксом">
            {navigation.map(([id, title]) => (
              <button
                key={id}
                disabled={busy}
                aria-current={view === id ? "page" : undefined}
                onClick={() => setView(id)}
              >
                {title}
              </button>
            ))}
          </nav>
          {p.legacyBackup && (
            <p className="legacy-notice">
              Проект перенесён из редактора кадров. Старые изображения сохранены
              в папке проекта. Исходные данные: {p.legacyBackup}. Создайте целые
              страницы заново.
            </p>
          )}
          <fieldset
            disabled={busy && view !== "video"}
            className="workspace-fieldset"
          >
            <Workspace p={p} view={view} run={run} />
          </fieldset>
        </>
      )}
    </div>
  );
}
