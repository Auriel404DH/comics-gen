import { useState } from "react";
import type { ResourceFile } from "../../shared/resourceSchema";
import type { Run } from "../setup/Setup";
import { useResourceHistory } from "./useResourceHistory";

export function SolutionHistory({
  initial,
  saved,
  dirty,
  replaceDraft,
  run,
}: {
  initial: ResourceFile;
  saved: boolean;
  dirty: boolean;
  replaceDraft: (file: ResourceFile) => void;
  run: Run;
}) {
  const [preview, setPreview] = useState<ResourceFile>();
  const history = useResourceHistory(
    "solution",
    initial.definition.id,
    saved && initial.kind === "solution",
  );
  if (initial.kind !== "solution") return null;
  return (
    <section>
      <h3>
        История карточки · версия {initial.definition.version?.number ?? 1}
      </h3>
      <p className="muted">
        Восстановление открывает черновик. Сохранение создаёт новую версию;
        страницы сохраняют свои копии.
      </p>
      {!saved && <p>История появится после первого сохранения.</p>}
      {history.map((version) => (
        <div className="version-row" key={version.id}>
          <span>
            v{version.number} ·{" "}
            {version.createdAt
              ? new Date(version.createdAt).toLocaleString("ru-RU")
              : "Дата неизвестна"}{" "}
            · {version.note}
          </span>
          <button
            disabled={dirty}
            onClick={() =>
              void run(async () =>
                setPreview(
                  await window.comics.readSolutionVersion(
                    initial.definition.id,
                    version.id,
                  ),
                ),
              )
            }
          >
            Посмотреть версию {version.number}
          </button>
        </div>
      ))}
      {preview?.kind === "solution" && (
        <div>
          <h4>Просмотр версии {preview.definition.version?.number}</h4>
          <pre className="mono">
            {JSON.stringify(preview.definition, null, 2)}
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
          <button
            disabled={dirty}
            onClick={() => {
              const draft = structuredClone(preview);
              draft.definition.version = initial.definition.version;
              replaceDraft(draft);
              setPreview(undefined);
            }}
          >
            Восстановить в черновик
          </button>
          <button onClick={() => setPreview(undefined)}>
            Закрыть просмотр версии
          </button>
        </div>
      )}
    </section>
  );
}
