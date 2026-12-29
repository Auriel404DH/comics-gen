import { WizardFrameItem } from "./WizardFrameItem";
import { useEffect, useRef, useState } from "react";
import type { Project } from "../../shared/model";
import type { View } from "../../renderer/ProjectSidebar";
import { StyleLibrary } from "../styles/StyleLibrary";
import { ScriptProperties } from "../script/ScriptProperties";
import { WizardIdea } from "./WizardIdea";
import { WizardScenario } from "./WizardScenario";
import { WizardCanvas } from "./WizardCanvas";
import {
  resumeWizardStep,
  nextWizardFrame,
  wizardSteps,
  type WizardStep,
} from "./wizardState";
import "./wizard.css";

type Actions = {
  home: () => void;
  open: () => void;
  openArchive: () => void;
  saves: () => void;
  archive: () => void;
  import: () => void;
  scenario: () => void;
  prompt: () => void;
  export: () => void;
  loopExport: () => void;
  exportScenario: () => void;
  workbench: (view?: View) => void;
  run: (work: () => Promise<void>) => Promise<void>;
};
function readStep(project: Project) {
  try {
    return resumeWizardStep(
      project,
      localStorage.getItem(`comic-wizard:${project.id}`),
    );
  } catch {
    return resumeWizardStep(project);
  }
}
function WizardHeader({
  project,
  saveState,
  busy,
  actions,
  step,
}: {
  project: Project;
  saveState: string;
  busy: boolean;
  actions: Actions;
  step: WizardStep;
}) {
  return (
    <header className="wizard-header">
      <span className="wizard-wordmark">Comic Studio</span>
      <strong>{project.story.title || "Новая история"}</strong>
      <span className="status">{busy ? "Выполняется…" : saveState}</span>
      <button
        onClick={() =>
          actions.workbench(
            step === "idea" || step === "scenario"
              ? "script"
              : step === "styles"
                ? "styles"
                : "editor",
          )
        }
      >
        Рабочий стол
      </button>
      <details className="wizard-project-menu">
        <summary>Проект</summary>
        <div
          onClick={(event) => {
            if ((event.target as HTMLElement).closest("button"))
              event.currentTarget.closest("details")?.removeAttribute("open");
          }}
        >
          <button disabled={busy} onClick={actions.home}>
            Главная
          </button>
          <button disabled={busy} onClick={actions.saves}>
            Сохранения
          </button>
          <button disabled={busy} onClick={actions.open}>
            Открыть
          </button>
          <button disabled={busy} onClick={actions.openArchive}>
            Из архива
          </button>
          <button disabled={busy} onClick={actions.archive}>
            Сохранить архив
          </button>
          <button onClick={actions.exportScenario}>
            Сохранить сценарий с ID
          </button>
          <button onClick={() => actions.workbench("trash")}>
            Корзина проекта
          </button>
        </div>
      </details>
    </header>
  );
}
function WizardFooter({
  step,
  hasFrames,
  ideaReady,
  hasNextFrame,
  imageApproved,
  onBack,
  onNext,
  actions,
}: {
  step: WizardStep;
  hasFrames: boolean;
  ideaReady: boolean;
  hasNextFrame: boolean;
  imageApproved: boolean;
  onBack: () => void;
  onNext: () => void;
  actions: Actions;
}) {
  const label = {
    idea: "Выбрать стиль",
    styles: "Перейти к сценарию",
    scenario: hasFrames ? "Перейти к страницам" : "Подготовить запрос сценария",
    pages: hasFrames ? "Перейти к изображениям" : "Перейти к сценарию",
    images: hasNextFrame ? "Следующий кадр" : "Текст и выпуск",
    finish: "Экспорт PNG",
  }[step];
  const primary = () => {
    if (step === "finish") actions.export();
    else if (step === "scenario" && !hasFrames) actions.scenario();
    else onNext();
  };
  return (
    <footer className="wizard-footer">
      <button disabled={step === "idea"} onClick={onBack}>
        Назад
      </button>
      <div className="toolbar-group">
        {(step === "idea" || step === "scenario") && (
          <button onClick={actions.import}>Импорт сценария</button>
        )}
        <button
          className={step !== "images" || imageApproved ? "primary" : undefined}
          disabled={
            (step === "idea" && !ideaReady) || (step === "finish" && !hasFrames)
          }
          onClick={primary}
        >
          {label}
        </button>
      </div>
    </footer>
  );
}
export function WizardWorkspace({
  project,
  pageId,
  frameId,
  textId,
  saveState,
  busy,
  error,
  onClearError,
  onSelect,
  onPage,
  onDrop,
  actions,
}: {
  project: Project;
  pageId?: string;
  frameId?: string;
  textId?: string;
  saveState: string;
  busy: boolean;
  error: string;
  onClearError: () => void;
  onSelect: (frame: string, text?: string) => void;
  onPage: (id: string) => void;
  onDrop: (event: React.DragEvent) => void;
  actions: Actions;
}) {
  const [step, setStep] = useState<WizardStep>(() => readStep(project));
  const heading = useRef<HTMLHeadingElement>(null);
  const previousFrames = useRef(Object.keys(project.frames).length);
  const frames = project.pages.flatMap((page) => page.frameIds);
  const selectedFrame = frameId ? project.frames[frameId] : undefined;
  const imageApproved =
    selectedFrame?.variants.some(
      (item) =>
        item.id === selectedFrame.activeVariantId && item.review === "approved",
    ) ?? false;
  function go(next: WizardStep) {
    setStep(next);
    try {
      localStorage.setItem(`comic-wizard:${project.id}`, next);
    } catch {
      /* Navigation remains available when local storage is unavailable. */
    }
  }
  useEffect(() => {
    heading.current?.focus();
  }, [step]);
  useEffect(() => {
    if (!previousFrames.current && frames.length) go("pages");
    previousFrames.current = frames.length;
  }, [frames.length]);
  const current = wizardSteps.find((item) => item.id === step)!;
  const visual = step === "pages" || step === "images" || step === "finish";
  function next() {
    const nextFrame = step === "images" && nextWizardFrame(project, frameId);
    if (nextFrame) {
      const owner = project.pages.find((page) =>
        page.frameIds.includes(nextFrame),
      )!;
      onPage(owner.id);
      onSelect(nextFrame);
      return;
    }
    if (step === "pages" && !frames.length) go("scenario");
    else
      go(
        wizardSteps[
          Math.min(5, wizardSteps.findIndex((item) => item.id === step) + 1)
        ].id,
      );
  }
  return (
    <div className="app-shell wizard-shell">
      <WizardHeader
        project={project}
        saveState={saveState}
        busy={busy}
        actions={actions}
        step={step}
      />
      <div className="wizard-body">
        <nav className="wizard-nav" aria-label="Шаги создания комикса">
          <p className="wizard-nav-label">Ваша история</p>
          {wizardSteps.map((item, index) => (
            <button
              key={item.id}
              aria-current={step === item.id ? "step" : undefined}
              className={step === item.id ? "active" : ""}
              onClick={() => go(item.id)}
            >
              <span className="wizard-number">{index + 1}</span>
              <span>
                {item.title}
                <small>{item.hint}</small>
              </span>
            </button>
          ))}
          {visual && (
            <div className="wizard-page-list">
              <p className="wizard-nav-label">Страницы и кадры</p>
              {project.pages.map((page, pi) => (
                <div key={page.id}>
                  <button
                    className={pageId === page.id ? "selected" : ""}
                    onClick={() => onPage(page.id)}
                  >
                    Страница {pi + 1}
                  </button>
                  {pageId === page.id &&
                    page.frameIds.map((id, fi) => (
                      <WizardFrameItem
                        key={id}
                        project={project}
                        frameId={id}
                        number={fi + 1}
                        selected={id === frameId}
                        onSelect={onSelect}
                      />
                    ))}
                </div>
              ))}
            </div>
          )}
          <button
            className="wizard-library-link"
            onClick={() => actions.workbench("styles")}
          >
            Редактировать библиотеку
          </button>
        </nav>
        <main
          className="wizard-main"
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDrop}
        >
          <div className="wizard-heading">
            <p>
              Шаг {wizardSteps.findIndex((item) => item.id === step) + 1} из 6
            </p>
            <h1 ref={heading} tabIndex={-1}>
              {current.title}
            </h1>
          </div>
          {error && (
            <div role="alert" className="error">
              {error}
              <button onClick={onClearError}>Закрыть сообщение</button>
            </div>
          )}
          <div
            className={`wizard-content ${visual ? "wizard-content-visual" : ""}`}
          >
            {step === "idea" && <WizardIdea project={project} />}
            {step === "styles" && (
              <>
                <p className="wizard-lead">
                  Переносим технику референса. Герои и палитра остаются вашими.
                </p>
                <StyleLibrary
                  locked={project.styleLocked}
                  selectionOnly
                  onSelect={() => go("scenario")}
                />
                {project.styleLocked && (
                  <p>
                    Стиль истории зафиксирован; можно продолжить с текущим
                    профилем.
                  </p>
                )}
              </>
            )}
            {step === "scenario" && (
              <>
                <WizardScenario project={project} />
                <details className="wizard-extra">
                  <summary>Дополнительные настройки и пакеты истории</summary>
                  <ScriptProperties
                    project={project}
                    run={actions.run}
                    onChooseStyle={() => go("styles")}
                    onScenario={actions.scenario}
                  />
                </details>
              </>
            )}
            {visual && (
              <WizardCanvas
                key={step}
                project={project}
                pageId={pageId}
                frameId={frameId}
                textId={textId}
                step={step}
                onSelect={onSelect}
                onPrompt={actions.prompt}
                onLoopExport={actions.loopExport}
              />
            )}
          </div>
          <WizardFooter
            step={step}
            hasFrames={!!frames.length}
            hasNextFrame={!!nextWizardFrame(project, frameId)}
            imageApproved={imageApproved}
            ideaReady={!!project.story.idea.trim() || !!frames.length}
            actions={actions}
            onBack={() =>
              go(
                wizardSteps[
                  Math.max(
                    0,
                    wizardSteps.findIndex((item) => item.id === step) - 1,
                  )
                ].id,
              )
            }
            onNext={next}
          />
        </main>
      </div>
    </div>
  );
}
