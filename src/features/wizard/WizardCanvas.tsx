import { useState } from "react";
import type { Project, Page, Frame } from "../../shared/model";
import { SceneCanvas } from "../editor/SceneCanvas";
import { LayoutSuggestions } from "../editor/LayoutSuggestions";
import { PanelControls } from "../editor/PanelControls";
import { FrameLettering } from "../editor/FrameLettering";
import { LoopControls } from "../animation/LoopControls";
import { WizardFrame } from "./WizardFrame";
import type { WizardStep } from "./wizardState";
import { changeProject } from "../projects/projectStore";
function LayoutInspector({
  project,
  page,
  frame,
}: {
  project: Project;
  page: Page;
  frame?: Frame;
}) {
  return (
    <>
      <h2>Композиция страницы</h2>
      {page.layoutNeedsAdaptation && (
        <div role="status" className="warning">
          <p>Состав страницы изменился. Проверьте разметку и кадрирование.</p>
          <button
            onClick={() =>
              changeProject((p) => {
                delete p.pages.find((item) => item.id === page.id)!
                  .layoutNeedsAdaptation;
                return p;
              })
            }
          >
            Разметка проверена
          </button>
        </div>
      )}
      <LayoutSuggestions key={page.id} project={project} pageId={page.id} />
      {frame && (
        <details className="wizard-extra">
          <summary>Форма и рамка выбранного кадра</summary>
          <PanelControls
            project={project}
            pageId={page.id}
            frameId={frame.id}
          />
        </details>
      )}
    </>
  );
}

export function WizardCanvas({
  project,
  pageId,
  frameId,
  textId,
  step,
  onSelect,
  onPrompt,
  onLoopExport,
}: {
  project: Project;
  pageId?: string;
  frameId?: string;
  textId?: string;
  step: WizardStep;
  onSelect: (frame: string, text?: string) => void;
  onPrompt: () => void;
  onLoopExport: () => void;
}) {
  const [animation, setAnimation] = useState(false);
  const page = project.pages.find((item) => item.id === pageId);
  const frame = frameId ? project.frames[frameId] : undefined;
  if (!page)
    return (
      <div className="wizard-note">
        <h2>Сначала нужен сценарий</h2>
        <p>
          Импортируйте готовый сценарий на третьем шаге или создайте страницы в
          рабочем столе.
        </p>
      </div>
    );
  return (
    <div className="wizard-editor">
      <div className="stage-wrap">
        <SceneCanvas
          key={`${step}-${animation}`}
          project={project}
          pageId={page.id}
          frameId={frameId}
          textId={step === "finish" ? textId : undefined}
          onSelect={onSelect}
          mode={
            animation
              ? "animation"
              : step === "pages"
                ? "layout"
                : step === "finish"
                  ? "lettering"
                  : "art"
          }
        />
      </div>
      <aside className="wizard-inspector" aria-label="Настройки текущего шага">
        {step === "pages" ? (
          <LayoutInspector project={project} page={page} frame={frame} />
        ) : step === "images" ? (
          <WizardFrame
            project={project}
            pageId={page.id}
            frameId={frameId}
            onSelect={onSelect}
            onPrompt={onPrompt}
          />
        ) : (
          <>
            <h2>Текст выбранного кадра</h2>
            {frame ? (
              <FrameLettering
                project={project}
                pageId={page.id}
                frameId={frame.id}
                textId={textId}
                onSelect={onSelect}
              />
            ) : (
              <p>Выберите кадр.</p>
            )}
            {frame?.activeVariantId && (
              <details
                className="wizard-extra"
                onToggle={(event) => setAnimation(event.currentTarget.open)}
              >
                <summary>Оживить выбранный кадр · необязательно</summary>
                <LoopControls frame={frame} />
                <button disabled={!frame.loop?.enabled} onClick={onLoopExport}>
                  Экспорт цикла
                </button>
                <p className="muted">
                  Включите эффект и проверьте несколько повторений. PNG остаётся
                  статичным.
                </p>
              </details>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
