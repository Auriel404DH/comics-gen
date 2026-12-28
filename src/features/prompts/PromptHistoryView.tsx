import type { PromptRecord } from "../../shared/promptSchema";

export function PromptHistoryView({
  records,
  onRestore,
}: {
  records: PromptRecord[];
  onRestore: (record: PromptRecord) => void;
}) {
  return (
    <details>
      <summary>История запросов · {records.length}</summary>
      {records
        .slice()
        .reverse()
        .map((record, i) => (
          <div className="card" key={record.id}>
            <p>
              {new Date(record.preparedAt).toLocaleString("ru-RU")} ·{" "}
              {record.config.mode} · {record.config.detail ?? "compact"}
            </p>
            <p>
              {record.style.name} ·{" "}
              {record.style.profile?.version ?? "стиль без версии"}
            </p>
            <textarea
              aria-label={`Подготовленный запрос из истории ${i + 1}`}
              readOnly
              value={record.text}
            />
            <p className="small">
              {record.sentText === undefined
                ? "Отправка не подтверждена"
                : "Отправленный текст подтверждён пользователем"}
            </p>
            {record.sentText !== undefined && (
              <textarea
                aria-label={`Отправленный текст из истории ${i + 1}`}
                readOnly
                value={record.sentText}
              />
            )}
            <button onClick={() => onRestore(record)}>
              Вернуть запрос {records.length - i}
            </button>
          </div>
        ))}
    </details>
  );
}
