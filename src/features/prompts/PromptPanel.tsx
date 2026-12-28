import { useState } from "react";
import type { Project } from "../../shared/model";
import type { PromptConfig, PromptRecord } from "../../shared/promptSchema";
import { buildPrompt, buildScenarioPrompt } from "./buildPrompt";
import { buildArtDirectionPrompt, buildContextPackage } from "./contextPackage";
import { promptConfig } from "./panelPromptContext";
import {
  contextReferences,
  resolvePromptReferences,
} from "./referenceSelection";
import { preparePrompt } from "./promptHistory";
import { PromptControls } from "./PromptControls";
import { PromptReferencePicker } from "./PromptReferencePicker";
import { GeometryReferenceTools } from "./GeometryReferenceTools";
import { PromptReviewTools, type PromptProposal } from "./PromptReviewTools";
import {
  changeProject,
  flushProject,
  showError,
} from "../projects/projectStore";
const copyLabels = {
  panel: "Копировать запрос",
  context: "Копировать контекст",
  direction: "Копировать инструкцию",
};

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
  const savedRecord = f?.promptHistory?.find((r) => r.id === f.prompt.recordId);
  const [config, setConfig] = useState<PromptConfig>(() =>
    f
      ? promptConfig(p, f.id)
      : { mode: "initial", notes: "", referenceIds: p.style.exampleAssetIds },
  );
  const [text, setText] = useState(
    () =>
      f?.prompt.text ||
      (f
        ? buildPrompt(
            p,
            f.id,
            config.mode,
            config.notes,
            config.referenceIds,
            config,
          )
        : buildScenarioPrompt(p)),
  );
  const [view, setView] = useState<keyof typeof copyLabels>("panel");
  const [pending, setPending] = useState<PromptProposal | null>(null);
  const [message, setMessage] = useState("");
  const [sentText, setSentText] = useState(savedRecord?.sentText ?? "");
  const [confirmed, setConfirmed] = useState(
    savedRecord?.sentText !== undefined,
  );
  const signature = JSON.stringify(config);
  const [built, setBuilt] = useState(signature);
  const stale =
    signature !== built || f?.prompt.sourceRevision === -1 || pending !== null;
  const noPrevious =
    config.mode === "refine" &&
    f &&
    !f.variants.some((v) => v.id === f.activeVariantId);
  const panelView = view === "panel";
  const displayed = panelView
    ? text
    : view === "context"
      ? buildContextPackage(p)
      : buildArtDirectionPrompt();
  const references =
    panelView && f
      ? resolvePromptReferences(p, f.id, config)
      : contextReferences(p);
  function persistDraft(value = text) {
    if (!f) return;
    changeProject((q) => {
      q.frames[f.id].prompt = {
        ...q.frames[f.id].prompt,
        text: value,
        config,
        manuallyEdited: true,
        sourceRevision: stale ? -1 : q.revision,
      };
      q.frames[f.id].referenceIds = [...config.referenceIds];
      return q;
    });
  }
  function accept(
    value: string,
    settings = config,
    manual = true,
    actualSent?: string,
  ) {
    if (
      f &&
      !changeProject((q) =>
        preparePrompt(q, f.id, value, settings, manual, actualSent),
      )
    )
      return false;
    setText(value);
    setConfig(settings);
    setBuilt(JSON.stringify(settings));
    setPending(null);
    setConfirmed(actualSent !== undefined);
    setSentText(actualSent ?? "");
    return true;
  }
  function rebuild() {
    if (!f) return;
    const next = buildPrompt(
      p,
      f.id,
      config.mode,
      config.notes,
      config.referenceIds,
      config,
    );
    if (text && text !== next) setPending({ text: next, config });
    else accept(next, config, false);
  }
  function restore(record: PromptRecord) {
    setPending({
      text: record.text,
      config: record.config,
      manual: true,
      ...(record.sentText !== undefined ? { sentText: record.sentText } : {}),
      ...(record.parentVariantId &&
      record.parentVariantId !== f?.activeVariantId
        ? {
            warning:
              "Для этого запроса использовался другой родительский вариант. Доработка применяется к текущему изображению; при необходимости сначала выберите прежний вариант.",
          }
        : {}),
    });
    setView("panel");
  }
  async function copy(bundle: boolean) {
    try {
      if (
        panelView &&
        !accept(
          text,
          config,
          f?.prompt.manuallyEdited ?? true,
          confirmed ? sentText || text : undefined,
        )
      )
        return;
      await flushProject();
      if (bundle)
        await window.comics.saveBundle(
          displayed,
          references.map((r) => r.assetId),
          references,
        );
      else await window.comics.copyText(displayed);
      setMessage(bundle ? "Пакет сохранён" : "Запрос скопирован");
    } catch (e) {
      showError(e);
    }
  }
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2>{f ? "Запрос для кадра" : "Создать сценарий в ChatGPT"}</h2>
          <button
            onClick={() => {
              persistDraft();
              onClose();
            }}
          >
            Закрыть
          </button>
        </div>
        <p className="muted">
          Отправляйте сообщения вручную в чат этого комикса. Подготовленный
          текст не даёт приложению доступа к внутреннему запросу генератора.
        </p>
        <label>Тип сообщения</label>
        <select
          aria-label="Тип сообщения"
          value={view}
          onChange={(e) => setView(e.target.value as keyof typeof copyLabels)}
        >
          <option value="panel">
            {f ? "Запрос кадра" : "Запрос сценария"}
          </option>
          <option value="context">Контекст чата</option>
          <option value="direction">Инструкция арт-директору</option>
        </select>
        {f && panelView && (
          <>
            <PromptControls
              project={p}
              config={config}
              onChange={(value) => {
                setConfig(value);
                setConfirmed(false);
              }}
            />
            <GeometryReferenceTools
              project={p}
              frameId={f.id}
              config={config}
              onChange={(value) => {
                setConfig(value);
                setConfirmed(false);
              }}
            />
            <PromptReferencePicker
              project={p}
              frameId={f.id}
              config={config}
              onChange={(value) => {
                setConfig(value);
                setConfirmed(false);
              }}
            />
            {noPrevious && (
              <p className="warning">
                Для доработки сначала импортируйте и выберите изображение.
              </p>
            )}
            <button disabled={!!noPrevious} onClick={rebuild}>
              Пересобрать промпт
            </button>
            {stale && (
              <div className="warning">
                <p>
                  Параметры, референсы или контекст изменились. Пересоберите
                  запрос либо явно подтвердите текущий текст.
                </p>
                <button disabled={!!noPrevious} onClick={() => accept(text)}>
                  Использовать текущий текст с этими настройками
                </button>
              </div>
            )}
          </>
        )}
        <label>
          {panelView
            ? "Итоговый промпт · можно редактировать"
            : "Контекст · копируется отдельно"}
        </label>
        <textarea
          className="prompt"
          aria-label="Итоговый промпт"
          readOnly={!panelView}
          value={displayed}
          onChange={(e) => {
            setText(e.target.value);
            setConfirmed(false);
            persistDraft(e.target.value);
          }}
        />
        {f && panelView && (
          <>
            <PromptReviewTools
              project={p}
              frameId={f.id}
              config={config}
              text={text}
              pending={pending}
              onAccept={(proposal) =>
                accept(
                  proposal.text,
                  proposal.config,
                  proposal.manual ?? false,
                  proposal.sentText,
                )
              }
              onKeep={() => accept(text)}
              onRestore={restore}
              sentText={sentText}
              confirmed={confirmed}
              onSentText={(value) => {
                setSentText(value);
                setConfirmed(false);
              }}
              onConfirmed={setConfirmed}
            />
          </>
        )}
        <div className="row">
          <button
            className="primary"
            disabled={panelView && !!f && (stale || !!noPrevious)}
            onClick={() => void copy(false)}
          >
            {copyLabels[view]}
          </button>
          <button
            disabled={panelView && !!f && (stale || !!noPrevious)}
            onClick={() => void copy(true)}
          >
            Сохранить с референсами
          </button>
        </div>
        <p className="small">{message}</p>
      </div>
    </div>
  );
}
