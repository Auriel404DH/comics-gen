import type { Project } from "../../shared/model";
import { changeProject } from "./projectStore";
import { restoreEntity, purgeTrash } from "./trashCommands";
export function ProjectTrash({ project: p }: { project: Project }) {
  return (
    <div className="form-area">
      <h1>Корзина</h1>
      <p className="muted">
        Удалённые страницы, кадры и варианты сохраняются до ручной очистки.
      </p>
      {p.trash.map((t) => (
        <div className="card" key={t.id} style={{ marginBottom: 12 }}>
          <h3>
            {{ page: "Страница", frame: "Кадр", variant: "Вариант" }[t.kind]} ·{" "}
            {t.page?.id.slice(0, 8) ||
              t.frame?.id.slice(0, 8) ||
              t.variant?.id.slice(0, 8)}
          </h3>
          <div className="row">
            <button
              onClick={() => changeProject((q) => restoreEntity(q, t.id))}
            >
              Восстановить
            </button>
            {t.kind === "frame" && (
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value)
                    changeProject((q) =>
                      restoreEntity(q, t.id, {
                        pageId: e.target.value,
                        index: 0,
                      }),
                    );
                }}
              >
                <option value="">Восстановить на страницу…</option>
                {p.pages
                  .filter((s) => s.frameIds.length < 8)
                  .map((s, i) => (
                    <option key={s.id} value={s.id}>
                      Страница {p.pages.indexOf(s) + 1}
                    </option>
                  ))}
              </select>
            )}
            <button
              className="danger"
              onClick={() => {
                if (
                  window.confirm(
                    "Окончательно удалить? Восстановление будет невозможно.",
                  )
                )
                  changeProject((q) => purgeTrash(q, [t.id]));
              }}
            >
              Удалить навсегда
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
