import { useEffect, useState } from "react";
import type { ResourceFile } from "../../shared/resourceSchema";
import {
  styleResourceChanges,
  type StyleRevision,
} from "../../shared/styleEvolution";
import { showError } from "../projects/projectStore";
import type { Run } from "../setup/Setup";

export function StyleEvolution({
  initial,
  current,
  saved,
  builtIn,
  dirty,
  readDraft,
  replaceDraft,
  onSaved,
  run,
}: {
  initial: ResourceFile;
  current?: ResourceFile;
  saved: boolean;
  builtIn: boolean;
  dirty: boolean;
  readDraft: () => ResourceFile;
  replaceDraft: (file: ResourceFile) => void;
  onSaved: (file: ResourceFile) => Promise<void>;
  run: Run;
}) {
  const [goal, setGoal] = useState(""),
    [history, setHistory] = useState<StyleRevision[]>([]),
    [preview, setPreview] = useState<ResourceFile>();
  useEffect(() => {
    if (!saved) return;
    let active = true;
    void window.comics
      .listStyleHistory(initial.definition.id)
      .then((items) => {
        if (active) setHistory(items);
      })
      .catch(showError);
    return () => {
      active = false;
    };
  }, [saved, initial.definition.id]);
  if (initial.kind !== "style") return null;
  const changes =
    current?.kind === "style"
      ? styleResourceChanges(initial, current)
      : "Исправь JSON, чтобы увидеть изменения.";
  const historicalChanges =
    preview?.kind === "style" ? styleResourceChanges(initial, preview) : "";
  return (
    <section className="style-evolution">
      <h3>Развитие стиля · версия {initial.definition.version?.number ?? 1}</h3>
      <p className="muted">
        Добавь новые референсы и подпиши их. Правила изменяются только после
        проверки и сохранения JSON. Комиксы сохраняют свою копию стиля.
      </p>
      <label>
        Что уточнить в чате
        <textarea
          value={goal}
          maxLength={8000}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Например: закрепить форму лиц и показать рисовку сверху"
        />
      </label>
      <div className="row">
        <button
          disabled={dirty || !saved}
          onClick={() =>
            void run(async () => {
              await window.comics.exportStyleEvolution(readDraft(), goal);
            })
          }
        >
          Развить стиль: экспорт пакета
        </button>
        {!builtIn && (
          <button
            onClick={() =>
              void run(async () => {
                const result =
                  await window.comics.importStyleEvolution(readDraft());
                if (result) replaceDraft(result);
              })
            }
          >
            Импортировать результат в черновик
          </button>
        )}
      </div>
      <p className="small muted">
        Перед экспортом сохрани изменения референсов и правил. Так ID картинок в
        пакете и библиотеке останутся согласованы. Пакет: полный JSON, запрос
        для чата и папка активных референсов. В ответе достаточно JSON без
        изображений — они соединятся по ID. После импорта проверь изменения и
        сохрани новую версию.
      </p>
      <details open={dirty}>
        <summary>Изменения относительно сохранённой версии</summary>
        <pre className="style-diff">
          {changes || "Правила и список референсов не изменились."}
        </pre>
      </details>
      {saved && (
        <details>
          <summary>История версий · {history.length}</summary>
          <div className="style-history">
            {[...history].reverse().map((version) => (
              <div key={version.id} className="row">
                <span>
                  v{version.number} · {version.note}{" "}
                  {version.createdAt &&
                    `· ${new Date(version.createdAt).toLocaleString("ru-RU")}`}
                </span>
                <button
                  disabled={dirty}
                  onClick={() =>
                    void run(async () =>
                      setPreview(
                        await window.comics.readStyleVersion(
                          initial.definition.id,
                          version.id,
                        ),
                      ),
                    )
                  }
                >
                  Посмотреть v{version.number}
                </button>
                {!builtIn && (
                  <button
                    disabled={
                      dirty || version.id === initial.definition.version?.id
                    }
                    onClick={() =>
                      void run(async () => {
                        const restored =
                          await window.comics.restoreStyleVersion(
                            initial.definition.id,
                            version.id,
                          );
                        if (restored) await onSaved(restored);
                      })
                    }
                  >
                    Восстановить v{version.number} новой версией
                  </button>
                )}
              </div>
            ))}
          </div>
          {preview && (
            <section>
              <h4>
                Сравнение с v
                {preview.kind === "style"
                  ? preview.definition.version?.number
                  : ""}
              </h4>
              <pre className="style-diff">
                {historicalChanges || "Содержимое совпадает с текущей версией."}
              </pre>
              <div className="resource-images">
                {preview.images.map((image) => (
                  <img
                    key={image.id}
                    src={image.dataUrl}
                    alt="Референс исторической версии"
                  />
                ))}
              </div>
            </section>
          )}
        </details>
      )}
    </section>
  );
}
