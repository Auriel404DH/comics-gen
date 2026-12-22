import { useState } from "react";
import type { Project } from "../../shared/model";
import {
  buildPrompt,
  selectReferences,
  buildScenarioPrompt,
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
  const f = frameId ? p.frames[frameId] : undefined,
    c = f?.prompt.config;
  const [mode, setMode] = useState<"initial" | "refine" | "fresh">(
      c?.mode ?? "initial",
    ),
    [notes, setNotes] = useState(c?.notes ?? ""),
    [refs, setRefs] = useState<string[]>(
      c?.referenceIds ??
        (f
          ? f.referenceIds.length
            ? f.referenceIds
            : selectReferences(p, f.id)
          : p.style.exampleAssetIds),
    );
  const [text, setText] = useState(
      f?.prompt.text ||
        (f ? buildPrompt(p, f.id, mode, notes, refs) : buildScenarioPrompt(p)),
    ),
    [pending, setPending] = useState<string | null>(null),
    [message, setMessage] = useState(""),
    [acknowledged, setAcknowledged] = useState(f?.prompt.sourceRevision !== -1);
  const signature = JSON.stringify({ mode, notes, refs });
  const [built, setBuilt] = useState(signature);
  const stale = signature !== built || !acknowledged || pending !== null;
  function saveDraft(value = text, manual = true) {
    if (f)
      return changeProject((q) => {
        q.frames[f.id].prompt = {
          text: value,
          sourceRevision: q.revision,
          manuallyEdited: manual,
          config: { mode, notes, referenceIds: refs },
        };
        q.frames[f.id].referenceIds = refs;
        return q;
      });
    return true;
  }
  function accept(value: string, manual: boolean) {
    setText(value);
    setPending(null);
    setBuilt(signature);
    setAcknowledged(true);
    saveDraft(value, manual);
  }
  function rebuild() {
    const next = f
      ? buildPrompt(p, f.id, mode, notes, refs)
      : buildScenarioPrompt(p);
    if (text && text !== next) setPending(next);
    else accept(next, false);
  }
  function close() {
    if (!stale) saveDraft();
    onClose();
  }
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2>{f ? "Запрос для кадра" : "Создать сценарий в ChatGPT"}</h2>
          <button onClick={close}>Закрыть</button>
        </div>
        <p className="muted">
          Отправьте запрос в чат этого комикса. Здесь можно проверить текст и
          все прикрепляемые референсы.
        </p>
        {f && (
          <>
            <select
              aria-label="Режим генерации"
              value={mode}
              onChange={(e) => setMode(e.target.value as typeof mode)}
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
                    type="checkbox"
                    style={{ width: 16 }}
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
            <button onClick={rebuild}>Пересобрать промпт</button>
          </>
        )}
        {stale && (
          <div className="warning">
            <p>
              Параметры, референсы или контекст изменились. Пересоберите запрос
              либо явно подтвердите использование текущего текста.
            </p>
            <button onClick={() => accept(text, true)}>
              Использовать текущий текст с этими настройками
            </button>
          </div>
        )}
        <label>Итоговый промпт · можно редактировать</label>
        <textarea
          className="prompt"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (!stale) saveDraft(e.target.value, true);
          }}
        />
        {pending !== null && (
          <div className="card">
            <label>Новая версия · текущая остаётся в поле выше</label>
            <textarea readOnly className="prompt" value={pending} />
            <div className="row">
              <button onClick={() => accept(pending, false)}>
                Принять новую версию
              </button>
              <button onClick={() => accept(text, true)}>
                Сохранить текущую версию
              </button>
            </div>
          </div>
        )}
        <div className="row">
          <button
            className="primary"
            disabled={stale}
            onClick={async () => {
              try {
                if (saveDraft()) {
                  await window.comics.copyText(text);
                  setMessage("Запрос скопирован");
                }
              } catch (e) {
                showError(e);
              }
            }}
          >
            Копировать запрос
          </button>
          <button
            disabled={stale}
            onClick={async () => {
              try {
                if (!saveDraft()) return;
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
