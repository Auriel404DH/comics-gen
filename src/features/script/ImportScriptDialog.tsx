import { useState } from "react";
import type { Project } from "../../shared/model";
import { parseScript, createFromScript } from "./parseScript";
import { previewImport, applyImport, type ImportPreview } from "./mergeScript";
import { changeProject, showError } from "../projects/projectStore";
export function ImportScriptDialog({
  project: p,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
  const [text, setText] = useState(""),
    [preview, setPreview] = useState<ImportPreview | null>(null),
    [choices, setChoices] = useState<Record<string, "local" | "incoming">>({}),
    [error, setError] = useState(""),
    [initial, setInitial] = useState<ReturnType<typeof parseScript> | null>(
      null,
    );
  function check() {
    const result = parseScript(text);
    if (!result.ok) {
      setError(result.issues.map((i) => `${i.path}: ${i.message}`).join("\n"));
      return;
    }
    try {
      if (p.styleLocked || p.pages.length || Object.keys(p.frames).length)
        setPreview(previewImport(p, result.document));
      else {
        createFromScript(p, result.document);
        setInitial(result);
      }
      setError("");
    } catch (e) {
      setError(String(e));
    }
  }
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>Импорт сценария</h2>
        {!preview && !initial && (
          <>
            <p className="muted">
              Откройте .comic.json из чата или вставьте его содержимое.
            </p>
            <button
              onClick={async () => {
                try {
                  const t = await window.comics.readScriptFile();
                  if (t) setText(t);
                } catch (e) {
                  showError(e);
                }
              }}
            >
              Открыть файл сценария
            </button>
            <textarea
              aria-label="JSON сценария"
              className="prompt"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="primary" onClick={check}>
              Проверить и посмотреть изменения
            </button>
          </>
        )}
        {initial?.ok && (
          <>
            <p>
              Будет создано страниц: {initial.document.pages.length}; кадров:{" "}
              {initial.document.pages.reduce((n, s) => n + s.frames.length, 0)}.
            </p>
            <p className="warning">
              Стиль будет зафиксирован для этой истории.
            </p>
            {initial.document.comicId !== p.id && (
              <p>
                Новый сценарий будет привязан к текущему пустому проекту.
                Будет использован стиль «{initial.document.style.name}» из файла.
              </p>
            )}
            <button
              className="primary"
              onClick={() => {
                if (changeProject((q) => createFromScript(q, initial.document)))
                  onClose();
              }}
            >
              Импортировать
            </button>
          </>
        )}
        {preview && (
          <>
            <p>
              Добавить: {preview.additions.length} · Изменить:{" "}
              {preview.updates.length} · В корзину: {preview.deletions.length}
            </p>
            <p>Удаляемых страниц: {preview.pageDeletions.length}</p>
            <details>
              <summary>Структура страниц из чата</summary>
              {preview.incoming.pages.map((s, i) => (
                <p key={s.id}>
                  {i + 1}. {s.id} · {s.frames.length} кадров ·{" "}
                  {s.templateId ?? "Автошаблон"}
                </p>
              ))}
            </details>
            {preview.deletions.length > 0 && (
              <p className="warning">
                Подтверждая импорт, вы переносите отсутствующие кадры в корзину.
              </p>
            )}
            {preview.conflicts.map((c) => (
              <div className="card" key={c.key} style={{ marginBottom: 12 }}>
                <h4>
                  {c.entityId} · {c.field}
                </h4>
                <label>В редакторе</label>
                <pre style={{ whiteSpace: "pre-wrap" }}>
                  {typeof c.local === "string"
                    ? c.local
                    : JSON.stringify(c.local, null, 2)}
                </pre>
                <label>Из чата</label>
                <pre style={{ whiteSpace: "pre-wrap" }}>
                  {typeof c.incoming === "string"
                    ? c.incoming
                    : JSON.stringify(c.incoming, null, 2)}
                </pre>
                <select
                  value={choices[c.key] ?? "local"}
                  onChange={(e) =>
                    setChoices({
                      ...choices,
                      [c.key]: e.target.value as "local" | "incoming",
                    })
                  }
                >
                  <option value="local">Сохранить правку редактора</option>
                  <option value="incoming">Принять изменение из чата</option>
                </select>
              </div>
            ))}
            <button
              className="primary"
              onClick={() => {
                try {
                  if (changeProject((q) => applyImport(q, preview, choices)))
                    onClose();
                } catch (e) {
                  setError(String(e));
                }
              }}
            >
              Применить изменения
            </button>
          </>
        )}
        {error && (
          <pre
            role="alert"
            className="error"
            style={{ whiteSpace: "pre-wrap" }}
          >
            {error}
          </pre>
        )}
        <button style={{ marginTop: 16, marginLeft: 8 }} onClick={onClose}>
          Отмена
        </button>
      </div>
    </div>
  );
}
