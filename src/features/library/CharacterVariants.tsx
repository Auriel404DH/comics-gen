import { useEffect, useState } from "react";
import {
  characterVariantSchema,
  type ResourceFile,
} from "../../shared/resourceSchema";
import type { LibraryStyle } from "../../shared/bridge";
import { uid } from "../../shared/model";
import { showError } from "../projects/projectStore";
import type { Run } from "../setup/Setup";

export function CharacterVariants({
  file,
  selectedId,
  onSelect,
  readDraft,
  replaceDraft,
  dirty,
  saved,
  run,
}: {
  file: ResourceFile;
  selectedId: string;
  onSelect: (id: string) => void;
  readDraft: () => ResourceFile;
  replaceDraft: (file: ResourceFile) => void;
  dirty: boolean;
  saved: boolean;
  run: Run;
}) {
  const [styles, setStyles] = useState<LibraryStyle[]>([]),
    [styleId, setStyleId] = useState("");
  useEffect(() => {
    void window.comics.listStyles().then(setStyles).catch(showError);
  }, []);
  if (file.kind !== "character") return null;
  const variants = file.definition.styleVariants ?? [],
    selected = variants.find((variant) => variant.id === selectedId);
  const available = styles.filter(
    (style) => !variants.some((variant) => variant.styleId === style.id),
  );
  return (
    <section className="style-evolution">
      <h3>Персонаж в разных стилях</h3>
      <label>
        Вариант рисовки
        <select
          value={selected?.id ?? ""}
          onChange={(e) => onSelect(e.target.value)}
        >
          <option value="">Общие характеристики и нейтральные референсы</option>
          {variants.map((variant) => (
            <option key={variant.id} value={variant.id}>
              {variant.styleName}
              {variant.styleVersion ? ` · v${variant.styleVersion.number}` : ""}
            </option>
          ))}
        </select>
      </label>
      <div className="row">
        <label>
          Добавить стиль
          <select value={styleId} onChange={(e) => setStyleId(e.target.value)}>
            <option value="">Выбери стиль из библиотеки</option>
            {available.map((style) => (
              <option key={style.id} value={style.id}>
                {style.name}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={!available.some((style) => style.id === styleId)}
          onClick={() =>
            void run(async () => {
              const draft = readDraft(),
                style = available.find((item) => item.id === styleId);
              if (draft.kind !== "character" || !style) return;
              const variant = characterVariantSchema.parse({
                id: uid(),
                styleId: style.id,
                styleName: style.name,
                styleGuide: [
                  style.description,
                  style.profile?.specification ?? style.profile?.visualCode,
                  style.rules ? JSON.stringify(style.rules) : "",
                  style.negativeRules?.join("\n"),
                ]
                  .filter(Boolean)
                  .join("\n\n"),
                styleVersion: style.version,
              });
              draft.definition.styleVariants = [
                ...(draft.definition.styleVariants ?? []),
                variant,
              ];
              replaceDraft(draft);
              onSelect(variant.id);
              setStyleId("");
            })
          }
        >
          Создать вариант
        </button>
      </div>
      {selected && (
        <>
          <p className="muted">
            Общие характеристики принадлежат персонажу. Особенности рисовки и
            картинки ниже относятся к «{selected.styleName}». Остальные варианты
            сохраняются.
          </p>
          <label>
            Особенности в этом стиле
            <textarea
              value={selected.description}
              onChange={(e) => {
                try {
                  const draft = readDraft();
                  if (draft.kind !== "character") return;
                  draft.definition.styleVariants =
                    draft.definition.styleVariants!.map((variant) =>
                      variant.id === selected.id
                        ? { ...variant, description: e.target.value }
                        : variant,
                    );
                  replaceDraft(draft);
                } catch (error) {
                  showError(error);
                }
              }}
            />
          </label>
          <div className="row">
            <button
              disabled={dirty || !saved}
              onClick={() =>
                void run(async () => {
                  await window.comics.exportCharacterVariant(
                    readDraft(),
                    selected.id,
                  );
                })
              }
            >
              Экспортировать JSON этого варианта
            </button>
            <button
              onClick={() =>
                void run(async () => {
                  const result = await window.comics.importCharacterVariant(
                    readDraft(),
                    selected.id,
                  );
                  if (result) replaceDraft(result);
                })
              }
            >
              Обновить этот вариант из JSON
            </button>
            <button
              onClick={() =>
                void run(async () => {
                  const result = await window.comics.deleteCharacterVariant(
                    readDraft(),
                    selected.id,
                  );
                  if (result) {
                    replaceDraft(result);
                    onSelect("");
                  }
                })
              }
            >
              Удалить вариант
            </button>
          </div>
          <p className="small muted">
            Перед экспортом сохрани изменения. В чате сохраняй ID персонажа, ID
            варианта и styleId. Обновляй только styleVariants выбранного стиля;
            images можно опустить, если картинки не менялись. После импорта
            проверь основной JSON и сохрани изменения.
          </p>
        </>
      )}
    </section>
  );
}
