import { useState } from "react";
import type { Project } from "../../shared/model";
import type { PromptConfig, PromptRecord } from "../../shared/promptSchema";
import { buildVisualPreparationPrompt } from "./contextPackage";
import { PromptHistoryView } from "./PromptHistoryView";
import { showError } from "../projects/projectStore";

export type PromptProposal = {
  text: string;
  config: PromptConfig;
  sentText?: string;
  manual?: boolean;
  warning?: string;
};
export function PromptReviewTools({
  project: p,
  frameId,
  config,
  text,
  pending,
  onAccept,
  onKeep,
  onRestore,
  sentText,
  confirmed,
  onSentText,
  onConfirmed,
}: {
  project: Project;
  frameId: string;
  config: PromptConfig;
  text: string;
  pending: PromptProposal | null;
  onAccept: (proposal: PromptProposal) => void;
  onKeep: () => void;
  onRestore: (record: PromptRecord) => void;
  sentText: string;
  confirmed: boolean;
  onSentText: (text: string) => void;
  onConfirmed: (confirmed: boolean) => void;
}) {
  const [preparation, setPreparation] = useState("");
  const words = text
    .split("\n")
    .filter((line) => !line.startsWith("Reference "))
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return (
    <>
      <p className="small">
        {words} слов.{" "}
        {config.detail === "full-context"
          ? "Самостоятельный запрос кадра без ограничения длины."
          : `Диапазон ${config.detail === "balanced" ? "80–150" : "55–75"} — ориентир, не лимит.`}{" "}
        Важные данные не обрезаются.
      </p>
      {pending && (
        <div className="card">
          <label>Новая версия · текущая остаётся выше</label>
          <textarea className="prompt" readOnly value={pending.text} />
          {pending.warning && <p className="warning">{pending.warning}</p>}
          <button onClick={() => onAccept(pending)}>
            Принять новую версию
          </button>
          <button onClick={onKeep}>Сохранить текущую версию</button>
        </div>
      )}
      <details>
        <summary>Отправленный текст · ручное подтверждение</summary>
        <textarea
          aria-label="Отправленный текст"
          value={sentText}
          onChange={(e) => onSentText(e.target.value)}
          placeholder="Если изменили сообщение в ChatGPT, вставьте его сюда"
        />
        <label className="row">
          <input
            type="checkbox"
            style={{ width: 16 }}
            checked={confirmed}
            onChange={(e) => onConfirmed(e.target.checked)}
          />
          Подтверждаю отправленный текст; пустое поле означает текущий промпт
        </label>
      </details>
      <details>
        <summary>Подготовить визуальный промпт через ChatGPT</summary>
        <p className="small">
          Необязательный шаг для длинных описаний. Результат можно вставить в
          итоговый промпт вручную.
        </p>
        <button
          onClick={() =>
            setPreparation(buildVisualPreparationPrompt(p, frameId, config))
          }
        >
          Подготовить сообщение
        </button>
        {preparation && (
          <>
            <textarea
              readOnly
              aria-label="Сообщение для подготовки промпта"
              value={preparation}
            />
            <button
              onClick={() =>
                window.comics.copyText(preparation).catch(showError)
              }
            >
              Копировать сообщение подготовки
            </button>
          </>
        )}
      </details>
      <PromptHistoryView
        records={p.frames[frameId].promptHistory ?? []}
        onRestore={onRestore}
      />
    </>
  );
}
