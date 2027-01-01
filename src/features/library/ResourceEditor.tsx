import { ResourceUse } from "./ResourceUse";
import { useState } from "react";
import {
  resourceFileSchema,
  copyResource,
  type ResourceFile,
} from "../../shared/resourceSchema";
import { showError } from "../projects/projectStore";
import { StyleEvolution } from "./StyleEvolution";
import { SolutionHistory } from "./SolutionHistory";
import { ReferenceNotes } from "./ReferenceNotes";
import { CharacterVariants } from "./CharacterVariants";
import { characterAssetIds } from "../../shared/characterVariants";
import { uid, type Project } from "../../shared/model";
import type { Run } from "../setup/Setup";

function editorText(file: ResourceFile) {
  const { images: _images, ...definition } = file;
  return JSON.stringify(definition, null, 2);
}
export function ResourceEditor({
  initial,
  initialVariantId = "",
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
  initialVariantId?: string;
  builtIn: boolean;
  saved: boolean;
  project: Project | null;
  run: Run;
  onSaved: (file: ResourceFile, variantId?: string) => Promise<void>;
  onCopy: (file: ResourceFile) => void;
  onDeleted: () => Promise<void>;
  onUse: () => void;
  onDirty: (dirty: boolean) => void;
}) {
  const [draft, setDraft] = useState(editorText(initial)),
    [images, setImages] = useState(initial.images),
    [dirty, setDirty] = useState(false),
    [versionNote, setVersionNote] = useState(""),
    [variantId, setVariantId] = useState(initialVariantId);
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
    if (file.kind === "style") {
      file.images = file.images.filter((image) => image.id !== id);
      file.definition.exampleAssetIds = file.definition.exampleAssetIds.filter(
        (assetId) => assetId !== id,
      );
      if (file.definition.referenceNotes)
        delete file.definition.referenceNotes[id];
    } else if (file.kind === "solution") {
      file.definition.referenceAssetIds =
        file.definition.referenceAssetIds.filter((assetId) => assetId !== id);
      file.images = file.images.filter((image) => image.id !== id);
    } else {
      const variant = file.definition.styleVariants?.find(
        (item) => item.id === variantId,
      );
      if (variant)
        variant.referenceAssetIds = variant.referenceAssetIds.filter(
          (assetId) => assetId !== id,
        );
      else
        file.definition.referenceAssetIds =
          file.definition.referenceAssetIds.filter((assetId) => assetId !== id);
      const used = new Set(characterAssetIds(file.definition));
      file.images = file.images.filter((image) => used.has(image.id));
    }
    replaceDraft(file);
  };
  let current: ResourceFile | undefined;
  try {
    current = readDraft();
  } catch {
    /* Invalid JSON remains editable. */
  }
  const selectedVariant =
    current?.kind === "character"
      ? current.definition.styleVariants?.find(
          (variant) => variant.id === variantId,
        )
      : undefined;
  const visibleIds =
    current?.kind === "character"
      ? (current.definition.styleVariants?.find(
          (variant) => variant.id === variantId,
        )?.referenceAssetIds ?? current.definition.referenceAssetIds)
      : undefined;
  const visibleImages = variantId.startsWith("new:")
    ? []
    : visibleIds
      ? images.filter((image) => visibleIds.includes(image.id))
      : images;
  return (
    <section className="resource-editor">
      <h2>{initial.definition.name}</h2>
      {builtIn && (
        <p className="notice">
          Встроенная запись доступна для чтения. Для правок создай копию.
        </p>
      )}
      {initial.kind === "solution" && (
        <p className="muted">
          Опишите принцип в description, применение в whenToUse, назначение в
          artisticPurpose, темп в pacing, эмоции в emotionalEffect,
          совместимость в compatibility, ограничения в limitations / avoid и
          заимствуемый приём в take. Изображения служат референсами постановки,
          а не задают стиль или сюжет.
        </p>
      )}
      <label>
        Определение JSON
        <textarea
          className="resource-json mono"
          aria-label="Определение JSON"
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
                  versionNote,
                );
                if (!result) return;
                markDirty(false);
                await onSaved(result, variantId);
              })
            }
          >
            Сохранить JSON
          </button>
        )}
        <button
          disabled={dirty}
          onClick={() => onCopy(copyResource(initial, uid()))}
        >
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
              setVersionNote("");
              markDirty(false);
            }}
          >
            Отменить изменения
          </button>
        )}
      </div>
      {initial.kind === "style" && (
        <>
          {!builtIn && (
            <label>
              Комментарий к новой версии
              <input
                value={versionNote}
                maxLength={2000}
                onChange={(e) => setVersionNote(e.target.value)}
              />
            </label>
          )}
          <StyleEvolution
            initial={initial}
            current={current}
            saved={saved}
            builtIn={builtIn}
            dirty={dirty}
            readDraft={readDraft}
            replaceDraft={replaceDraft}
            run={run}
            onSaved={onSaved}
          />
        </>
      )}
      {initial.kind === "solution" && (
        <>
          <label>
            Комментарий к новой версии
            <input
              value={versionNote}
              maxLength={2000}
              onChange={(event) => setVersionNote(event.target.value)}
            />
          </label>
          <SolutionHistory
            initial={initial}
            saved={saved}
            dirty={dirty}
            replaceDraft={replaceDraft}
            run={run}
          />
        </>
      )}
      <h3>Референсы</h3>
      {current?.kind === "character" && (
        <CharacterVariants
          file={current}
          selectedId={variantId}
          onSelect={setVariantId}
          readDraft={readDraft}
          replaceDraft={replaceDraft}
          dirty={dirty}
          saved={saved}
          run={run}
        />
      )}
      <div className="resource-images">
        {visibleImages.map((image) => (
          <figure key={image.id}>
            <img src={image.dataUrl} alt="Референс записи" />
            {current?.kind === "style" && (
              <ReferenceNotes
                readOnly={builtIn}
                value={current.definition.referenceNotes?.[image.id]}
                onChange={(value) => {
                  try {
                    const file = readDraft();
                    if (file.kind !== "style") return;
                    file.definition.referenceNotes = {
                      ...file.definition.referenceNotes,
                      [image.id]: value,
                    };
                    replaceDraft(file);
                  } catch (error) {
                    showError(error);
                  }
                }}
              />
            )}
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
          disabled={variantId.startsWith("new:")}
          onClick={() =>
            void run(async () =>
              replaceDraft(
                await window.comics.addResourceExample(
                  readDraft(),
                  selectedVariant?.id,
                ),
              ),
            )
          }
        >
          Добавить референс
        </button>
      )}
      {project && saved && (
        <ResourceUse
          initial={initial}
          project={project}
          dirty={dirty}
          run={run}
          onUse={onUse}
        />
      )}
    </section>
  );
}
