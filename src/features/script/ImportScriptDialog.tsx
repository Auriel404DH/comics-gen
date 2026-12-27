import { useState } from "react";
import type { ScriptOwner } from "../../shared/bridge";
import { usesScript, prepareScriptUpdate } from "./scriptIdentity";
import type { Project, ScriptDocument } from "../../shared/model";
import { parseScript, createFromScript } from "./parseScript";
import { previewImport, applyImport, type ImportPreview } from "./mergeScript";
import {
  changeProject,
  showError,
  flushProject,
  setProject,
} from "../projects/projectStore";
export function ImportScriptDialog({
  project: p,
  onClose,
  onProjectOpened,
}: {
  project: Project;
  onClose: () => void;
  onProjectOpened?: () => void;
}) {
  const [text, setText] = useState(""),
    [preview, setPreview] = useState<ImportPreview | null>(null),
    [choices, setChoices] = useState<Record<string, "local" | "incoming">>({}),
    [error, setError] = useState(""),
    [initial, setInitial] = useState<ReturnType<typeof parseScript> | null>(
      null,
    );
  const [busy, setBusy] = useState(false);
  const [routing, setRouting] = useState<{
    document: ScriptDocument;
    projects: ScriptOwner[];
  } | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  function review(document: ScriptDocument) {
    if (p.styleLocked || p.pages.length || Object.keys(p.frames).length)
      setPreview(previewImport(p, prepareScriptUpdate(p, document)));
    else {
      createFromScript(p, document);
      setInitial({ ok: true, document });
    }
    setRouting(null);
  }
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  async function check() {
    const result = parseScript(text);
    if (!result.ok) {
      setError(result.issues.map((i) => `${i.path}: ${i.message}`).join("\n"));
      return;
    }
    await run(async () => {
      await flushProject();
      const checked = await window.comics.inspectScript(text);
      setWarnings(checked.errors);
      setText(JSON.stringify(checked.document, null, 2));
      const populated =
        p.styleLocked || p.pages.length > 0 || Object.keys(p.frames).length > 0;
      const identityMismatch =
        !!p.exchange.scenarioId &&
        p.exchange.scenarioId !== checked.document.scenarioId;
      const ordinaryUpdate =
        checked.document.comicId === p.id &&
        checked.document.baseExchangeRevision !== null;
      if (
        identityMismatch ||
        (!ordinaryUpdate && checked.projects.length) ||
        (populated &&
          checked.document.comicId !== p.id &&
          !usesScript(p, checked.document))
      )
        setRouting({ document: checked.document, projects: checked.projects });
      else review(checked.document);
    });
  }
  function opened(project: Project) {
    setProject(project);
    onProjectOpened?.();
    onClose();
  }
  const identifiedDocument =
    routing?.document ?? (initial?.ok ? initial.document : preview?.incoming);
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>Импорт сценария</h2>
        <fieldset
          disabled={busy}
          style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
        >
          {!preview && !initial && !routing && (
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
              <button className="primary" onClick={() => void check()}>
                Проверить и посмотреть изменения
              </button>
            </>
          )}
          {routing && (
            <div>
              <h3>
                {routing.projects.length
                  ? "Этот сценарий уже есть"
                  : "Это отдельный сценарий"}
              </h3>
              <p className="muted">
                {routing.projects.length
                  ? "Он уже используется в комиксах ниже. Можно открыть один из них или создать новый комикс по этому сценарию."
                  : "В текущем комиксе уже есть другой сценарий. Можно создать новый комикс, сохранив текущий прогресс."}
              </p>
              <p className="small">
                ID сценария: {routing.document.scenarioId}
              </p>
              {routing.projects.map((owner) => (
                <div className="card" key={owner.root}>
                  <strong>
                    {owner.title}
                    {owner.id === p.id ? " · текущий комикс" : ""}
                  </strong>
                  <p className="small">{owner.root}</p>
                  <button
                    onClick={() =>
                      void run(async () => {
                        await flushProject();
                        if (owner.status === "trashed")
                          await window.comics.setProjectStatus(
                            owner.root,
                            "restore",
                          );
                        opened(
                          await window.comics.openRecentProject(owner.root),
                        );
                      })
                    }
                  >
                    {owner.status === "trashed"
                      ? "Восстановить и открыть комикс"
                      : "Перейти к комиксу"}
                  </button>
                </div>
              ))}
              <div className="row" style={{ marginTop: 16, flexWrap: "wrap" }}>
                <button
                  className="primary"
                  onClick={() =>
                    void run(async () => {
                      await flushProject();
                      opened(
                        await window.comics.createProjectFromScript(
                          routing.document,
                        ),
                      );
                    })
                  }
                >
                  Создать новый комикс
                </button>
                {usesScript(p, routing.document) && (
                  <button
                    onClick={() => {
                      try {
                        review(routing.document);
                        setError("");
                      } catch (e) {
                        setError(String(e));
                      }
                    }}
                  >
                    Посмотреть изменения в текущем комиксе
                  </button>
                )}
                <button
                  onClick={() => {
                    setRouting(null);
                    setError("");
                  }}
                >
                  Назад
                </button>
              </div>
            </div>
          )}
          {warnings.length > 0 && (
            <p className="warning" role="alert">
              Не удалось проверить часть проектов: {warnings.join("; ")}
            </p>
          )}
          {busy && <p role="status">Проверяется и сохраняется…</p>}
          {initial?.ok && (
            <>
              <p>
                Будет создано страниц: {initial.document.pages.length}; кадров:{" "}
                {initial.document.pages.reduce(
                  (n, s) => n + s.frames.length,
                  0,
                )}
                .
              </p>
              <p className="warning">
                Стиль будет зафиксирован для этой истории.
              </p>
              {initial.document.comicId !== p.id && (
                <p>
                  Новый сценарий будет привязан к текущему пустому проекту.
                  Будет использован стиль «{initial.document.style.name}» из
                  файла.
                </p>
              )}
              <button
                className="primary"
                onClick={() => {
                  if (
                    changeProject((q) => createFromScript(q, initial.document))
                  )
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
                  Подтверждая импорт, вы переносите отсутствующие кадры в
                  корзину.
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
          {identifiedDocument && (
            <button
              style={{ marginTop: 16 }}
              onClick={() =>
                void run(async () => {
                  await window.comics.saveText(
                    "scenario.comic.json",
                    JSON.stringify(identifiedDocument, null, 2),
                  );
                })
              }
            >
              Сохранить сценарий с ID
            </button>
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
        </fieldset>
      </div>
    </div>
  );
}
