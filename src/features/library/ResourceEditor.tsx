import { useState } from "react";
import {
  resourceFileSchema,
  type ResourceFile,
} from "../../shared/resourceSchema";
import { flushProject, setProject } from "../projects/projectStore";
import { uid, type Project } from "../../shared/model";
import type { Run } from "../setup/Setup";

function editorText(file: ResourceFile) {
  const { images: _images, ...definition } = file;
  return JSON.stringify(definition, null, 2);
}
function copyResource(file: ResourceFile) {
  const copy = structuredClone(file),
    id = uid();
  copy.definition.id = id;
  copy.definition.name += " copy";
  if (copy.kind === "style" && copy.definition.profile)
    copy.definition.profile.id = id;
  return copy;
}
export function ResourceEditor({
  initial,
  builtIn,
  saved,
  project,
  run,
  onSaved,
  onCopy,
  onDeleted,
  onUse,
  onDirty,
}: {
  initial: ResourceFile;
  builtIn: boolean;
  saved: boolean;
  project: Project | null;
  run: Run;
  onSaved: (file: ResourceFile) => Promise<void>;
  onCopy: (file: ResourceFile) => void;
  onDeleted: () => Promise<void>;
  onUse: () => void;
  onDirty: (dirty: boolean) => void;
}) {
  const [draft, setDraft] = useState(editorText(initial)),
    [images, setImages] = useState(initial.images),
    [dirty, setDirty] = useState(false),
    [target, setTarget] = useState("");
  const markDirty = (value: boolean) => {
    setDirty(value);
    onDirty(value);
  };
  const readDraft = () => {
    const parsed = JSON.parse(draft);
    const file = resourceFileSchema.parse({
      ...parsed,
      images: parsed.images ?? images,
    });
    if (file.kind !== initial.kind)
      throw Error("Тип записи нельзя менять в редакторе");
    return file;
  };
  const replaceDraft = (file: ResourceFile) => {
    setDraft(editorText(file));
    setImages(file.images);
    markDirty(true);
  };
  const removeImage = (id: string) => {
    const file = readDraft();
    file.images = file.images.filter((image) => image.id !== id);
    if (file.kind === "style")
      file.definition.exampleAssetIds = file.definition.exampleAssetIds.filter(
        (assetId) => assetId !== id,
      );
    else
      file.definition.referenceAssetIds =
        file.definition.referenceAssetIds.filter((assetId) => assetId !== id);
    replaceDraft(file);
  };
  return (
    <section className="resource-editor">
      <h2>{initial.definition.name}</h2>
      {builtIn && (
        <p className="notice">
          Встроенная запись доступна для чтения. Для правок создай копию.
        </p>
      )}
      <label>
        Определение JSON
        <textarea
          className="resource-json mono"
          spellCheck={false}
          readOnly={builtIn}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            markDirty(true);
          }}
        />
      </label>
      <p className="muted">
        Правила генерации — на английском. Референсы показаны ниже и включаются
        в экспортируемый JSON.
      </p>
      <div className="row">
        {!builtIn && (
          <button
            className="primary"
            onClick={() =>
              void run(async () => {
                const result = await window.comics.saveResource(
                  readDraft(),
                  saved ? initial.definition.id : undefined,
                );
                if (!result) return;
                markDirty(false);
                await onSaved(result);
              })
            }
          >
            Сохранить JSON
          </button>
        )}
        <button disabled={dirty} onClick={() => onCopy(copyResource(initial))}>
          Создать копию
        </button>
        <button
          disabled={!saved || dirty}
          onClick={() =>
            void run(async () => {
              await window.comics.exportResource(
                initial.kind,
                initial.definition.id,
              );
            })
          }
        >
          Экспортировать JSON
        </button>
        {saved && (
          <button
            disabled={dirty}
            onClick={() =>
              void run(async () => {
                if (
                  await window.comics.deleteResource(
                    initial.kind,
                    initial.definition.id,
                  )
                )
                  await onDeleted();
              })
            }
          >
            Удалить из библиотеки
          </button>
        )}
        {dirty && (
          <button
            onClick={() => {
              setDraft(editorText(initial));
              setImages(initial.images);
              markDirty(false);
            }}
          >
            Отменить изменения
          </button>
        )}
      </div>
      <h3>Референсы</h3>
      <div className="resource-images">
        {images.map((image) => (
          <figure key={image.id}>
            <img src={image.dataUrl} alt="Референс записи" />
            {!builtIn && (
              <button
                onClick={() => void run(async () => removeImage(image.id))}
              >
                Убрать референс
              </button>
            )}
          </figure>
        ))}
      </div>
      {!builtIn && (
        <button
          onClick={() =>
            void run(async () =>
              replaceDraft(await window.comics.addResourceExample(readDraft())),
            )
          }
        >
          Добавить референс
        </button>
      )}
      {project && saved && (
        <div className="resource-use">
          <h3>Использовать в «{project.story.title}»</h3>
          {initial.kind === "character" && (
            <label>
              Персонаж проекта
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              >
                <option value="">Добавить нового</option>
                {project.story.characters.map((character) => (
                  <option key={character.id} value={character.id}>
                    {character.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            className="primary"
            disabled={dirty}
            onClick={() =>
              void run(async () => {
                await flushProject();
                const p =
                  initial.kind === "style"
                    ? await window.comics.selectLibraryStyle(
                        initial.definition.id,
                      )
                    : await window.comics.selectLibraryCharacter(
                        initial.definition.id,
                        target || undefined,
                      );
                setProject(p);
                onUse();
              })
            }
          >
            {initial.kind === "style"
              ? "Выбрать стиль для комикса"
              : "Добавить персонажа в комикс"}
          </button>
          <p className="muted">
            В комиксе сохраняется отдельная копия. Изменения библиотеки не
            меняют готовые страницы.
          </p>
        </div>
      )}
    </section>
  );
}
