import type { Project } from "../shared/model";
import { changeProject } from "../features/projects/projectStore";
import {
  addPage,
  addFrame,
  moveFrame,
  reorderPages,
} from "../features/pages/pageCommands";
import { trashEntity } from "../features/projects/trashCommands";
export type View = "editor" | "script" | "styles" | "trash";
export function ProjectSidebar({
  project: p,
  pageId,
  frameId,
  view,
  onView: setView,
  onPage,
  onFrame,
  onCreate: create,
  busy,
}: {
  project: Project | null;
  pageId?: string;
  frameId?: string;
  view: View;
  onView: (view: View) => void;
  onPage: (id: string) => void;
  onFrame: (id: string) => void;
  onCreate: () => void;
  busy: boolean;
}) {
  return (
    <nav className="sidebar" aria-label="Страницы и кадры">
      <div className="section-label">ПРОЕКТ</div>
      {(
        [
          ["editor", "▦ Редактор"],
          ["script", "≡ Сценарий"],
          ["styles", "◈ Библиотека стилей"],
          ["trash", `♲ Корзина${p ? ` · ${p.trash.length}` : ""}`],
        ] as const
      ).map(([id, title]) => (
        <button
          key={id}
          className={`nav-item ${view === id ? "active" : ""}`}
          disabled={!p && id !== "styles"}
          onClick={() => setView(id)}
        >
          {title}
        </button>
      ))}
      <div className="divider" />
      <div className="section-label">СТРАНИЦЫ</div>
      {p?.pages.map((s, pi) => (
        <div key={s.id}>
          <button
            className={`page-item ${pageId === s.id ? "selected" : ""}`}
            onClick={() => {
              onPage(s.id);
            }}
          >
            Страница {pi + 1}{" "}
            <span className="small">· {s.frameIds.length} кадров</span>
          </button>
          {pageId === s.id && (
            <>
              <div className="row">
                <button
                  aria-label="Страницу вверх"
                  disabled={!pi}
                  onClick={() =>
                    changeProject((q) => {
                      const ids = q.pages.map((s) => s.id);
                      [ids[pi - 1], ids[pi]] = [ids[pi], ids[pi - 1]];
                      return reorderPages(q, ids);
                    })
                  }
                >
                  ↑
                </button>
                <button
                  aria-label="Страницу вниз"
                  disabled={pi === p.pages.length - 1}
                  onClick={() =>
                    changeProject((q) => {
                      const ids = q.pages.map((s) => s.id);
                      [ids[pi], ids[pi + 1]] = [ids[pi + 1], ids[pi]];
                      return reorderPages(q, ids);
                    })
                  }
                >
                  ↓
                </button>
                <button
                  className="danger"
                  onClick={() =>
                    changeProject((q) => trashEntity(q, "page", s.id))
                  }
                >
                  В корзину
                </button>
              </div>
              {s.frameIds.map((id, fi) => (
                <div key={id}>
                  <button
                    className={`frame-item ${frameId === id ? "selected" : ""}`}
                    onClick={() => {
                      onFrame(id);
                    }}
                  >
                    Кадр {fi + 1} {p.frames[id].activeVariantId ? "●" : "○"}
                  </button>
                  {frameId === id && (
                    <div className="row" style={{ marginLeft: 16 }}>
                      <button
                        aria-label="Кадр вверх"
                        disabled={!fi}
                        onClick={() =>
                          changeProject((q) => moveFrame(q, id, s.id, fi - 1))
                        }
                      >
                        ↑
                      </button>
                      <button
                        aria-label="Кадр вниз"
                        disabled={fi === s.frameIds.length - 1}
                        onClick={() =>
                          changeProject((q) => moveFrame(q, id, s.id, fi + 1))
                        }
                      >
                        ↓
                      </button>
                      <button
                        className="danger"
                        aria-label="Удалить кадр"
                        onClick={() =>
                          changeProject((q) => trashEntity(q, "frame", id))
                        }
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
              ))}
              <button
                className="frame-item"
                disabled={s.frameIds.length >= 8}
                onClick={() =>
                  changeProject((q) => addFrame(q, s.id, s.frameIds.length))
                }
              >
                ＋ Кадр
              </button>
            </>
          )}
        </div>
      ))}
      {p && (
        <button
          className="page-item"
          onClick={() => changeProject((q) => addPage(q, q.pages.length))}
        >
          ＋ Страница
        </button>
      )}
      <div className="divider" />
      <button onClick={create} disabled={busy}>
        ＋ Новый проект
      </button>
      {p && (
        <div className="info-card">
          <span>СТИЛЬ ИСТОРИИ</span>
          <h4>{p.style.name}</h4>
          <p>{p.styleLocked ? "Зафиксирован" : "Можно изменить до импорта"}</p>
        </div>
      )}
    </nav>
  );
}
