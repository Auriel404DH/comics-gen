import type { Project, Variant } from "../../shared/model";
import { changeProject } from "../projects/projectStore";
import { useState } from "react";

export function VariantGenerationInfo({
  frameId,
  variant: v,
}: {
  frameId: string;
  variant: Variant;
}) {
  const [open, setOpen] = useState(false);
  const update = (patch: Partial<Variant>) =>
    changeProject((p: Project) => {
      const target = p.frames[frameId].variants.find(
        (variant) => variant.id === v.id,
      )!;
      Object.assign(target, patch);
      return p;
    });
  const record = v.generation?.prompt;
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Оценка и происхождение варианта</summary>
      {open && (
        <>
          <label>Художественная оценка</label>
          <select
            aria-label="Художественная оценка"
            value={v.review ?? "imported"}
            onChange={(e) =>
              update({ review: e.target.value as Variant["review"] })
            }
          >
            <option value="imported">Импортирован · не утверждён</option>
            <option value="approved">Утверждён для референсов</option>
            <option value="needs-refinement">Нужно исправление</option>
            <option value="rejected">Отклонён</option>
          </select>
          <label className="row">
            <input
              type="checkbox"
              style={{ width: 16 }}
              checked={v.excludeFromReferences ?? false}
              onChange={(e) =>
                update({ excludeFromReferences: e.target.checked })
              }
            />
            Исключить из автоподбора
          </label>
          {v.generation && (
            <p className="small">
              Импорт:{" "}
              {new Date(v.generation.importedAt).toLocaleString("ru-RU")}
            </p>
          )}
          {record ? (
            <>
              <p>
                {record.style.name} ·{" "}
                {record.style.profile?.version ?? "стиль без версии"} ·{" "}
                {record.config.mode} · {record.config.detail ?? "compact"}
              </p>
              <label>Подготовленный запрос</label>
              <textarea
                readOnly
                aria-label="Запрос варианта"
                value={record.text}
              />
              {record.sentText !== undefined ? (
                <>
                  <label>Отправленный текст · подтверждён пользователем</label>
                  <textarea readOnly value={record.sentText} />
                </>
              ) : (
                <p className="small">
                  Отправленный текст не подтверждён. Внутренний запрос
                  генератора неизвестен приложению.
                </p>
              )}
              {v.generation?.staleAtImport && (
                <p className="warning">
                  На момент импорта черновик отличался от сохранённой подготовки
                  или был устаревшим. Проверьте соответствие изображения.
                </p>
              )}
              {record.parentVariantId && (
                <p className="small">
                  Родительский вариант: {record.parentVariantId}
                </p>
              )}
            </>
          ) : (
            <p className="small">
              Для этого изображения сохранённого запроса нет.
            </p>
          )}
        </>
      )}
    </details>
  );
}
