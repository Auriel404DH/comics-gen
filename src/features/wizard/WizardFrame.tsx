import type { Project } from "../../shared/model";
import { changeProject, showError } from "../projects/projectStore";
import { addVariant, setActiveVariant } from "../frames/variantCommands";
import { VariantGenerationInfo } from "../frames/VariantGenerationInfo";
import { EditorProperties } from "../editor/EditorProperties";
export function WizardFrame({
  project,
  pageId,
  frameId,
  onSelect,
  onPrompt,
}: {
  project: Project;
  pageId: string;
  frameId?: string;
  onSelect: (frame: string, text?: string) => void;
  onPrompt: () => void;
}) {
  const frame = frameId ? project.frames[frameId] : undefined;
  const variant = frame?.variants.find(
    (item) => item.id === frame.activeVariantId,
  );
  if (!frame) return <p>Выберите кадр слева.</p>;
  async function importImage() {
    try {
      const image = await window.comics.importImage();
      if (image) changeProject((p) => addVariant(p, frame!.id, image));
    } catch (error) {
      showError(error);
    }
  }
  return (
    <>
      <p className="wizard-frame-status">
        {variant
          ? {
              approved: "Готово",
              rejected: "Нужна замена",
              "needs-refinement": "Нужна доработка",
              imported: "Нужна проверка",
            }[variant.review ?? "imported"]
          : "Нет изображения"}
      </p>
      <h2>{frame.action || "Кадр без описания"}</h2>
      <p className="muted">{frame.composition}</p>
      <button className={variant ? "" : "primary"} onClick={onPrompt}>
        {variant
          ? "Исправить или создать другой вариант"
          : "Подготовить запрос кадра"}
      </button>
      <button onClick={() => void importImage()}>Добавить изображение</button>
      {variant && (
        <>
          {variant.review !== "approved" && (
            <button
              className="primary"
              onClick={() =>
                changeProject((p) => {
                  p.frames[frame.id].variants.find(
                    (item) => item.id === variant.id,
                  )!.review = "approved";
                  return p;
                })
              }
            >
              Принять кадр
            </button>
          )}
          <VariantGenerationInfo
            key={variant.id}
            frameId={frame.id}
            variant={variant}
          />
          <details className="wizard-extra">
            <summary>Варианты · {frame.variants.length}</summary>
            {frame.variants.map((item, index) => (
              <button
                key={item.id}
                aria-pressed={item.id === variant.id}
                onClick={() =>
                  changeProject((p) => setActiveVariant(p, frame.id, item.id))
                }
              >
                Вариант {index + 1}
              </button>
            ))}
          </details>
        </>
      )}
      <details className="wizard-extra">
        <summary>Кадрирование и все параметры кадра</summary>
        <EditorProperties
          project={project}
          pageId={pageId}
          frameId={frame.id}
          onSelect={onSelect}
          onPrompt={onPrompt}
        />
      </details>
      <p className="muted">
        Скопированный запрос не считается отправленным. Изображение добавляется
        вручную после генерации.
      </p>
    </>
  );
}
