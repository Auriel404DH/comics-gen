import { useState } from "react";
import type { Project } from "../../shared/model";
import {
  buildPrompt,
  selectReferences,
  buildScenarioPrompt,
  buildStyleTestPrompt,
} from "./buildPrompt";
import {
  changeProject,
  flushProject,
  showError,
} from "../projects/projectStore";
export function PromptPanel({
  project: p,
  frameId,
  onClose,
}: {
  project: Project;
  frameId?: string;
  onClose: () => void;
}) {
  const f = frameId ? p.frames[frameId] : undefined;
  const [mode, setMode] = useState<"initial" | "refine" | "fresh">("initial"),
    [notes, setNotes] = useState(""),
    [refs, setRefs] = useState<string[]>(
      f
        ? f.referenceIds.length
          ? f.referenceIds
          : selectReferences(p, f.id)
        : p.style.exampleAssetIds,
    ),
    [text, setText] = useState(
      f?.prompt.text ||
        (f
          ? buildPrompt(p, f.id, "initial", "", refs)
          : buildScenarioPrompt(p)),
    ),
    [message, setMessage] = useState(""),
    [pending, setPending] = useState<string | null>(null);
  function rebuild(m = mode) {
    const next = f
      ? buildPrompt(p, f.id, m, notes, refs)
      : buildScenarioPrompt(p);
    if (text && text !== next) {
      setPending(next);
      return;
    }
    setText(next);
  }
  async function copy() {
    try {
      if (f)
        changeProject((q) => {
          q.frames[f.id].prompt = {
            text,
            sourceRevision: q.revision,
            manuallyEdited: true,
          };
          q.frames[f.id].referenceIds = refs;
          return q;
        });
      await window.comics.copyText(text);
      setMessage("Запрос скопирован");
    } catch (e) {
      showError(e);
    }
  }
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2>{f ? "Запрос для кадра" : "Создать сценарий в ChatGPT"}</h2>
          <button onClick={onClose}>Закрыть</button>
        </div>
        <p className="muted">
          Отправьте запрос в чат этого комикса. Картинку затем перетащите в
          кадр.
        </p>
        {f && (
          <>
            <select
              value={mode}
              onChange={(e) => {
                const m = e.target.value as typeof mode;
                setMode(m);
                rebuild(m);
              }}
            >
              <option value="initial">Создать кадр</option>
              <option value="refine">Доработать текущую картинку</option>
              <option value="fresh">Сгенерировать с нуля</option>
            </select>
            <label>Что изменить · English</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <label>Референсы</label>
            <div style={{ maxHeight: 150, overflow: "auto" }}>
              {Object.values(p.assets).map((a) => (
                <label key={a.id} className="row">
                  <input
                    style={{ width: 16 }}
                    type="checkbox"
                    checked={refs.includes(a.id)}
                    onChange={(e) =>
                      setRefs(
                        e.target.checked
                          ? [...refs, a.id]
                          : refs.filter((r) => r !== a.id),
                      )
                    }
                  />
                  {a.id.slice(0, 12)} · {a.width}×{a.height}
                </label>
              ))}
            </div>
            <button onClick={() => rebuild()}>Пересобрать промпт</button>
          </>
        )}
        <label>Итоговый промпт · можно редактировать</label>
        <textarea
          className="prompt"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (f)
              changeProject((q) => {
                q.frames[f.id].prompt = {
                  text: e.target.value,
                  sourceRevision: q.revision,
                  manuallyEdited: true,
                };
                q.frames[f.id].referenceIds = refs;
                return q;
              });
          }}
        />
        {pending !== null && (
          <div className="card">
            <h3>Пересборка промпта</h3>
            <label>Новая версия · текущая версия остаётся в поле выше</label>
            <textarea className="prompt" readOnly value={pending} />
            <div className="row">
              <button
                onClick={() => {
                  setText(pending);
                  if (f)
                    changeProject((q) => {
                      q.frames[f.id].prompt = {
                        text: pending,
                        sourceRevision: q.revision,
                        manuallyEdited: false,
                      };
                      return q;
                    });
                  setPending(null);
                }}
              >
                Принять новую версию
              </button>
              <button onClick={() => setPending(null)}>
                Сохранить текущую
              </button>
            </div>
          </div>
        )}
        <div className="row">
          <button className="primary" onClick={copy}>
            Копировать запрос
          </button>
          <button
            onClick={async () => {
              try {
                await flushProject();
                const current = f?.variants.find(
                  (v) => v.id === f.activeVariantId,
                )?.assetId;
                await window.comics.saveBundle(text, [
                  ...new Set([
                    ...(mode === "refine" && current ? [current] : []),
                    ...refs.filter((r) => r !== current),
                  ]),
                ]);
                setMessage("Пакет сохранён");
              } catch (e) {
                showError(e);
              }
            }}
          >
            Сохранить с референсами
          </button>
        </div>
        <p className="small">{message}</p>
      </div>
    </div>
  );
}
